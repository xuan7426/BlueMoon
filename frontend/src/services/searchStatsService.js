import { ApiError, buildQueryString, isMockMode, request } from './apiClient';
import { getMockDb } from './mockDatabase';

const delay = (ms = 200) => new Promise((r) => setTimeout(r, ms));

export const searchStatsService = {
  // UC33: GET /search
  async globalSearch(params = {}) {
    if (!isMockMode()) {
      return request(`/search${buildQueryString(params)}`);
    }
    await delay(180);
    const db = getMockDb();
    const q = (params.keyword || '').trim().toLowerCase();
    const categories = params.categories?.length
      ? params.categories
      : ['APARTMENTS', 'RESIDENTS', 'FEES', 'PAYMENTS', 'VEHICLES', 'SERVICE_FEES'];

    const match = (text) => !q || String(text || '').toLowerCase().includes(q);

    return {
      apartments: categories.includes('APARTMENTS')
        ? db.apartments.filter((a) => match(a.code) || match(a.ownerName) || match(a.type))
        : [],
      residents: categories.includes('RESIDENTS')
        ? db.residents.filter((r) => match(r.fullName) || match(r.phone) || match(r.apartmentCode) || match(r.cccd))
        : [],
      fees: categories.includes('FEES')
        ? db.fees.filter((f) => match(f.id) || match(f.name) || match(f.category))
        : [],
      payments: categories.includes('PAYMENTS')
        ? db.payments.filter((p) => match(p.paymentCode) || match(p.receiptCode) || match(p.apartmentCode) || match(p.payerName))
        : [],
      vehicles: categories.includes('VEHICLES')
        ? db.vehicles.filter((v) => match(v.licensePlate) || match(v.apartmentCode) || match(v.ownerName) || match(v.brand))
        : [],
      serviceFees: categories.includes('SERVICE_FEES')
        ? db.serviceFees.filter((sf) => match(sf.apartmentCode) || match(sf.serviceName) || match(sf.period))
        : [],
    };
  },

  // UC34: GET /statistics/fee-collection/overview
  async getFeeCollectionOverview(params = {}) {
    if (!isMockMode()) {
      return request(`/statistics/fee-collection/overview${buildQueryString(params)}`);
    }
    await delay(180);
    const db = getMockDb();
    const allItems = filterAllChargeItems(db, params);

    const totalDue = allItems.reduce((s, i) => s + i.amountDue, 0);
    const totalPaid = allItems.reduce((s, i) => s + i.amountPaid, 0);
    const totalRemaining = Math.max(0, totalDue - totalPaid);
    const rate = totalDue > 0 ? Number(((totalPaid / totalDue) * 100).toFixed(1)) : 0;

    // Apartment completion stats
    const byApt = {};
    allItems.forEach((item) => {
      if (!byApt[item.apartmentCode]) byApt[item.apartmentCode] = { remaining: 0 };
      byApt[item.apartmentCode].remaining += item.remainingAmount;
    });
    const aptEntries = Object.values(byApt);
    const completedApartments = aptEntries.filter((a) => a.remaining === 0).length;
    const indebtedApartments = aptEntries.filter((a) => a.remaining > 0).length;

    return {
      totalAmountDue: totalDue,
      totalAmountPaid: totalPaid,
      totalRemainingAmount: totalRemaining,
      collectionRate: rate,
      completedApartments,
      indebtedApartments,
    };
  },

  // UC34: GET /statistics/fee-collection/by-period
  async getFeeCollectionByPeriod(params = {}) {
    if (!isMockMode()) {
      return request(`/statistics/fee-collection/by-period${buildQueryString(params)}`);
    }
    await delay(150);
    const db = getMockDb();
    const currentItems = filterAllChargeItems(db, { ...params, period: '12/2026' });
    const decDue = currentItems.reduce((s, i) => s + i.amountDue, 0);
    const decPaid = currentItems.reduce((s, i) => s + i.amountPaid, 0);

    return [
      { period: '07/2026', amountDue: 5200000, amountPaid: 5050000 },
      { period: '08/2026', amountDue: 5450000, amountPaid: 5300000 },
      { period: '09/2026', amountDue: 5100000, amountPaid: 4850000 },
      { period: '10/2026', amountDue: 5600000, amountPaid: 5410000 },
      { period: '11/2026', amountDue: 5900000, amountPaid: 5720000 },
      { period: '12/2026', amountDue: decDue || 5926000, amountPaid: decPaid || 3089500 },
    ];
  },

  // UC34: GET /statistics/fee-collection/by-type
  async getFeeCollectionByType(params = {}) {
    if (!isMockMode()) {
      return request(`/statistics/fee-collection/by-type${buildQueryString(params)}`);
    }
    await delay(150);
    const db = getMockDb();
    const allItems = filterAllChargeItems(db, params);
    const groups = {
      'Phí quản lý & cố định': { type: 'MANAGEMENT', due: 0, paid: 0, count: 0 },
      'Phí gửi xe hàng tháng': { type: 'PARKING', due: 0, paid: 0, count: 0 },
      'Phí dịch vụ (Điện, Nước, Net)': { type: 'SERVICE', due: 0, paid: 0, count: 0 },
    };

    allItems.forEach((item) => {
      const label =
        item.categoryKey === 'PARKING'
          ? 'Phí gửi xe hàng tháng'
          : item.categoryKey === 'SERVICE'
          ? 'Phí dịch vụ (Điện, Nước, Net)'
          : 'Phí quản lý & cố định';
      groups[label].due += item.amountDue;
      groups[label].paid += item.amountPaid;
      groups[label].count += 1;
    });

    return Object.entries(groups).map(([name, val]) => ({
      name,
      ...val,
      remaining: Math.max(0, val.due - val.paid),
      rate: val.due > 0 ? Number(((val.paid / val.due) * 100).toFixed(1)) : 0,
    }));
  },

  // UC34: GET /statistics/fee-collection/by-status
  async getFeeCollectionByStatus(params = {}) {
    if (!isMockMode()) {
      return request(`/statistics/fee-collection/by-status${buildQueryString(params)}`);
    }
    await delay(140);
    const db = getMockDb();
    const allItems = filterAllChargeItems(db, params);
    const paid = allItems.filter((i) => i.status === 'PAID').length;
    const partiallyPaid = allItems.filter((i) => i.status === 'PARTIALLY_PAID').length;
    const unpaid = allItems.filter((i) => i.status === 'UNPAID').length;
    const total = allItems.length || 1;

    return {
      total: allItems.length,
      paid,
      partiallyPaid,
      unpaid,
      paidPercent: Number(((paid / total) * 100).toFixed(1)),
      partiallyPaidPercent: Number(((partiallyPaid / total) * 100).toFixed(1)),
      unpaidPercent: Number(((unpaid / total) * 100).toFixed(1)),
    };
  },

  // UC35: GET /statistics/contributions/overview
  async getContributionsOverview(params = {}) {
    if (!isMockMode()) {
      return request(`/statistics/contributions/overview${buildQueryString(params)}`);
    }
    await delay(150);
    const programs = filterPrograms(getMockDb().contributionPrograms, params);
    return {
      totalPrograms: programs.length,
      totalTargetAmount: programs.reduce((s, p) => s + p.targetAmount, 0),
      totalReceivedAmount: programs.reduce((s, p) => s + p.receivedAmount, 0),
      totalContributionCount: programs.reduce((s, p) => s + p.contributionCount, 0),
    };
  },

  // UC35: GET /statistics/contributions/programs
  async getContributionPrograms(params = {}) {
    if (!isMockMode()) {
      return request(`/statistics/contributions/programs${buildQueryString(params)}`);
    }
    await delay(160);
    return filterPrograms(getMockDb().contributionPrograms, params);
  },

  // UC35: GET /statistics/contributions/programs/{programId}
  async getContributionProgramDetail(programId) {
    if (!isMockMode()) {
      return request(`/statistics/contributions/programs/${programId}`);
    }
    await delay(160);
    const db = getMockDb();
    const program = db.contributionPrograms.find((p) => p.id === programId);
    if (!program) throw new ApiError(404, 'Không tìm thấy chương trình đóng góp.');
    const records = db.contributionRecords.filter((r) => r.programId === programId);
    return { program, records };
  },
};

function filterAllChargeItems(db, params = {}) {
  const mappedAptFees = db.apartmentFees.map((af) => ({
    ...af,
    period: af.periodName,
    categoryKey: 'MANAGEMENT',
  }));
  const mappedParking = db.parkingFees.map((pf) => ({
    ...pf,
    categoryKey: 'PARKING',
  }));
  const mappedService = db.serviceFees.map((sf) => ({
    ...sf,
    categoryKey: 'SERVICE',
  }));

  const combined = [...mappedAptFees, ...mappedParking, ...mappedService];
  return combined.filter((item) => {
    const mPeriod = !params.period || item.period === params.period;
    const mType = !params.categoryType || item.categoryKey === params.categoryType;
    const mStatus = !params.status || item.status === params.status;
    return mPeriod && mType && mStatus;
  });
}

function filterPrograms(programs, params = {}) {
  const q = (params.keyword || '').trim().toLowerCase();
  const status = params.status || '';
  const fromDate = params.fromDate || '';
  const toDate = params.toDate || '';

  return programs.filter((p) => {
    const mQ = !q || p.id.toLowerCase().includes(q) || p.name.toLowerCase().includes(q);
    const mStatus = !status || p.status === status;
    const mFrom = !fromDate || p.startDate >= fromDate;
    const mTo = !toDate || p.endDate <= toDate;
    return mQ && mStatus && mFrom && mTo;
  });
}
