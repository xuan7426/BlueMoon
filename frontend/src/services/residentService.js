import { ApiError, buildQueryString, isMockMode, paginateList, request } from './apiClient';
import { formatAdminLabel, getStoredUser } from './authService';
import { getMockDb, saveMockDb } from './mockDatabase';

const delay = (ms = 200) => new Promise((r) => setTimeout(r, ms));

const mapResidenceRecord = (record) => record ? ({
  ...record,
  id: record.id,
  type: record.type === 'TAM_TRU' ? 'TEMPORARY_RESIDENCE' : record.type === 'TAM_VANG' ? 'TEMPORARY_ABSENCE' : record.type,
  apartmentCode: record.currentApartmentCode ?? record.apartmentCode ?? '',
  status: record.status === 'ENDED' ? 'CANCELLED' : record.status,
}) : record;

const syncApartmentOwner = (db, apartmentCode) => {
  const aptIdx = (db.apartments || []).findIndex((a) => a.code === apartmentCode);
  if (aptIdx === -1) return;
  const activeResidents = (db.residents || []).filter(
    (r) => r.apartmentCode === apartmentCode && r.status !== 'CHUYEN_DI'
  );
  const owner = activeResidents.find((r) => r.isOwner || r.relationship === 'Chủ hộ');
  db.apartments[aptIdx] = {
    ...db.apartments[aptIdx],
    ownerName: owner ? owner.fullName : activeResidents[0]?.fullName || '—',
    status: activeResidents.length > 0 ? 'IN_USE' : db.apartments[aptIdx].status,
  };
};

export const residentService = {
  // UC16: GET /residents
  async listResidents(params = {}) {
    if (!isMockMode()) {
      return request(`/residents${buildQueryString(params)}`);
    }
    await delay();
    const db = getMockDb();
    const q = (params.keyword || '').trim().toLowerCase();
    const apartmentCode = params.apartmentCode || '';
    const status = params.status || '';

    const filtered = (db.residents || []).filter((r) => {
      const mQ =
        !q ||
        r.id.toLowerCase().includes(q) ||
        r.fullName.toLowerCase().includes(q) ||
        (r.cccd || '').toLowerCase().includes(q) ||
        (r.phone || '').toLowerCase().includes(q) ||
        (r.apartmentCode || '').toLowerCase().includes(q);
      const mApt = !apartmentCode || r.apartmentCode === apartmentCode;
      const mStatus = !status || r.status === status;
      return mQ && mApt && mStatus;
    });

    return paginateList(filtered, params.page || 0, params.size || 5);
  },

  // UC17: GET /residents/{residentId}
  async getResidentDetail(residentId) {
    if (!isMockMode()) {
      return request(`/residents/${residentId}`);
    }
    await delay(140);
    const found = (getMockDb().residents || []).find((r) => r.id === residentId);
    if (!found) throw new ApiError(404, 'Không tìm thấy cư dân.');
    return { ...found };
  },

  // UC16: POST /residents
  async createResident(payload) {
    if (!isMockMode()) {
      return request('/residents', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    await delay();
    const db = getMockDb();
    if (!payload.fullName?.trim() || !payload.apartmentCode) {
      throw new ApiError(400, 'Vui lòng nhập họ tên cư dân và chọn căn hộ liên kết.');
    }
    const apt = (db.apartments || []).find((a) => a.code === payload.apartmentCode);
    if (!apt) {
      throw new ApiError(404, 'Căn hộ liên kết không tồn tại.');
    }
    if (
      payload.cccd?.trim() &&
      (db.residents || []).some((r) => r.cccd && r.cccd === payload.cccd.trim())
    ) {
      throw new ApiError(409, `Số CCCD "${payload.cccd.trim()}" đã tồn tại trong hệ thống.`);
    }

    const nextNum = 12 + (db.residents?.length || 0) + 1;
    const newResident = {
      id: `CD-${String(nextNum).padStart(4, '0')}`,
      fullName: payload.fullName.trim(),
      dob: payload.dob || '',
      gender: payload.gender || 'Nam',
      cccd: (payload.cccd || '').trim(),
      phone: (payload.phone || '').trim(),
      address: (payload.address || '').trim(),
      apartmentCode: payload.apartmentCode,
      relationship: payload.relationship || 'Thành viên',
      isOwner: Boolean(payload.isOwner),
      status: payload.status || 'THUONG_TRU',
    };

    db.residents.unshift(newResident);
    syncApartmentOwner(db, newResident.apartmentCode);
    saveMockDb(db);
    return newResident;
  },

  // UC17: PATCH /residents/{residentId}
  async updateResident(residentId, payload) {
    if (!isMockMode()) {
      return request(`/residents/${residentId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    }
    await delay();
    const db = getMockDb();
    const idx = (db.residents || []).findIndex((r) => r.id === residentId);
    if (idx === -1) throw new ApiError(404, 'Không tìm thấy cư dân.');

    const current = db.residents[idx];
    if (
      payload.cccd?.trim() &&
      db.residents.some((r, i) => i !== idx && r.cccd === payload.cccd.trim())
    ) {
      throw new ApiError(409, `Số CCCD "${payload.cccd.trim()}" đã thuộc về cư dân khác.`);
    }

    const updated = {
      ...current,
      ...payload,
      fullName: (payload.fullName ?? current.fullName).trim(),
      cccd: (payload.cccd ?? current.cccd ?? '').trim(),
      phone: (payload.phone ?? current.phone ?? '').trim(),
      address: (payload.address ?? current.address ?? '').trim(),
    };

    db.residents[idx] = updated;
    syncApartmentOwner(db, current.apartmentCode);
    if (updated.apartmentCode !== current.apartmentCode) {
      syncApartmentOwner(db, updated.apartmentCode);
    }
    saveMockDb(db);
    return updated;
  },

  // UC18: GET /resident-changes
  async listResidentChanges(params = {}) {
    if (!isMockMode()) {
      return request(`/resident-changes${buildQueryString(params)}`);
    }
    await delay();
    const db = getMockDb();
    const q = (params.keyword || '').trim().toLowerCase();
    const apartmentCode = params.apartmentCode || '';
    const residentId = params.residentId || '';
    const changeType = params.changeType || '';

    const filtered = (db.residentChanges || []).filter((c) => {
      const mQ =
        !q ||
        c.id.toLowerCase().includes(q) ||
        c.apartmentCode.toLowerCase().includes(q) ||
        c.residentName.toLowerCase().includes(q) ||
        (c.reason || '').toLowerCase().includes(q);
      const mApt = !apartmentCode || c.apartmentCode === apartmentCode;
      const mRes = !residentId || c.residentId === residentId;
      const mType = !changeType || c.changeType === changeType;
      return mQ && mApt && mRes && mType;
    });

    return paginateList(filtered, params.page || 0, params.size || 5);
  },

  // UC18: POST /resident-changes
  async createResidentChange(payload) {
    if (!isMockMode()) {
      return request('/resident-changes', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    await delay();
    const db = getMockDb();
    const currentAdmin = getStoredUser();
    const { apartmentCode, changeType, changeDate, reason } = payload;

    if (!apartmentCode || !changeType || !changeDate || !reason?.trim()) {
      throw new ApiError(400, 'Vui lòng nhập đầy đủ căn hộ, loại biến động, ngày và lý do.');
    }

    let targetResident = null;

    if (changeType === 'INCREASE') {
      if (payload.residentId) {
        const idx = db.residents.findIndex((r) => r.id === payload.residentId);
        if (idx === -1) throw new ApiError(404, 'Không tìm thấy cư dân.');
        db.residents[idx] = {
          ...db.residents[idx],
          apartmentCode,
          relationship: payload.newRelationship || db.residents[idx].relationship || 'Thành viên',
          status: 'THUONG_TRU',
        };
        targetResident = db.residents[idx];
      } else {
        if (!payload.newResidentName?.trim()) {
          throw new ApiError(400, 'Vui lòng nhập họ tên cư dân mới chuyển đến.');
        }
        const nextResNum = 12 + (db.residents?.length || 0) + 1;
        targetResident = {
          id: `CD-${String(nextResNum).padStart(4, '0')}`,
          fullName: payload.newResidentName.trim(),
          dob: payload.newResidentDob || '',
          gender: payload.newResidentGender || 'Nam',
          cccd: (payload.newResidentCccd || '').trim(),
          phone: (payload.newResidentPhone || '').trim(),
          address: `P. ${apartmentCode} BlueMoon, Hà Nội`,
          apartmentCode,
          relationship: payload.newRelationship || 'Thành viên',
          isOwner: payload.newRelationship === 'Chủ hộ',
          status: 'THUONG_TRU',
        };
        db.residents.unshift(targetResident);
      }
    } else if (changeType === 'DECREASE') {
      const idx = db.residents.findIndex((r) => r.id === payload.residentId);
      if (idx === -1) throw new ApiError(404, 'Vui lòng chọn cư dân chuyển đi.');
      db.residents[idx] = {
        ...db.residents[idx],
        status: 'CHUYEN_DI',
      };
      targetResident = db.residents[idx];
    } else if (changeType === 'RELATIONSHIP_CHANGE') {
      const idx = db.residents.findIndex((r) => r.id === payload.residentId);
      if (idx === -1) throw new ApiError(404, 'Vui lòng chọn cư dân cần thay đổi quan hệ.');
      if (!payload.newRelationship?.trim()) {
        throw new ApiError(400, 'Vui lòng chọn hoặc nhập quan hệ mới với chủ hộ.');
      }
      db.residents[idx] = {
        ...db.residents[idx],
        relationship: payload.newRelationship.trim(),
        isOwner: payload.newRelationship.trim() === 'Chủ hộ',
      };
      targetResident = db.residents[idx];
    }

    syncApartmentOwner(db, apartmentCode);

    const nextChangeNum = (db.residentChanges?.length || 0) + 1;
    const newChange = {
      id: `BD-${String(nextChangeNum).padStart(3, '0')}`,
      apartmentCode,
      residentId: targetResident.id,
      residentName: targetResident.fullName,
      changeType,
      changeDate,
      reason: reason.trim(),
      recordedBy: formatAdminLabel(currentAdmin),
      createdAt: new Date().toISOString(),
    };

    db.residentChanges.unshift(newChange);
    saveMockDb(db);
    return newChange;
  },

  // UC19: GET /residence-records
  async listResidenceRecords(params = {}) {
    if (!isMockMode()) {
      const query = {
        residentId: params.residentId,
        apartmentId: params.apartmentId,
        type: params.type ? (params.type === 'TEMPORARY_RESIDENCE' ? 'TAM_TRU' : params.type === 'TEMPORARY_ABSENCE' ? 'TAM_VANG' : params.type) : undefined,
        status: params.status === 'CANCELLED' ? 'ENDED' : (params.status === 'EXPIRED' ? undefined : undefined),
        page: 0,
        size: 100,
      };
      const response = await request(`/residence-records${buildQueryString(query)}`);
      const data = response?.data ?? response;
      if (!data?.content) return data;
      let content = data.content.map(mapResidenceRecord);
      const keyword = (params.keyword || '').trim().toLowerCase();
      if (keyword) content = content.filter((record) => `${record.id} ${record.residentName || ''} ${record.apartmentCode || ''}`.toLowerCase().includes(keyword));
      if (params.status === 'EXPIRED') content = content.filter((record) => record.expired);
      else if (params.status === 'ACTIVE') content = content.filter((record) => record.status === 'ACTIVE' && !record.expired);
      else if (params.status === 'CANCELLED') content = content.filter((record) => record.status === 'CANCELLED');
      return paginateList(content, params.page || 0, params.size || 10);
    }
    await delay();
    const db = getMockDb();
    const q = (params.keyword || '').trim().toLowerCase();
    const status = params.status || '';
    const type = params.type || '';

    const filtered = (db.residenceRecords || []).filter((rec) => {
      const mQ =
        !q ||
        rec.id.toLowerCase().includes(q) ||
        rec.residentName.toLowerCase().includes(q) ||
        rec.apartmentCode.toLowerCase().includes(q);
      const mStatus = !status || rec.status === status;
      const mType = !type || rec.type === type;
      return mQ && mStatus && mType;
    });

    return paginateList(filtered, params.page || 0, params.size || 5);
  },

  // UC19: GET /residence-records/{recordId}
  async getResidenceRecordDetail(recordId) {
    if (!isMockMode()) {
      const response = await request(`/residence-records/${recordId}`);
      return mapResidenceRecord(response?.data ?? response);
    }
    await delay(140);
    const rec = (getMockDb().residenceRecords || []).find((r) => r.id === recordId);
    if (!rec) throw new ApiError(404, 'Không tìm thấy hồ sơ tạm trú/tạm vắng.');
    return { ...rec };
  },

  // UC19: POST /residence-records
  async createResidenceRecord(payload) {
    if (!isMockMode()) {
      const response = await request('/residence-records', {
        method: 'POST',
        body: JSON.stringify({
          residentId: Number(payload.residentId),
          type: payload.type === 'TEMPORARY_RESIDENCE' ? 'TAM_TRU' : payload.type === 'TEMPORARY_ABSENCE' ? 'TAM_VANG' : payload.type,
          startDate: payload.startDate,
          endDate: payload.endDate || null,
          address: payload.address?.trim() || null,
          reason: payload.reason?.trim() || null,
        }),
      });
      return mapResidenceRecord(response?.data ?? response);
    }
    await delay();
    const db = getMockDb();
    const resident = (db.residents || []).find((r) => r.id === payload.residentId);
    if (!resident) {
      throw new ApiError(404, 'Cư dân không tồn tại trong hệ thống.');
    }
    if (!payload.startDate || !payload.endDate || payload.startDate > payload.endDate) {
      throw new ApiError(400, 'Ngày bắt đầu không được lớn hơn ngày kết thúc.');
    }

    const nextNum = (db.residenceRecords?.length || 0) + 1;
    const newRecord = {
      id: `HS-${String(nextNum).padStart(3, '0')}`,
      residentId: resident.id,
      residentName: resident.fullName,
      apartmentCode: resident.apartmentCode,
      type: payload.type,
      startDate: payload.startDate,
      endDate: payload.endDate,
      reason: (payload.reason || '').trim(),
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };

    db.residenceRecords.unshift(newRecord);
    saveMockDb(db);
    return newRecord;
  },

  // UC19: PATCH /residence-records/{recordId}
  async updateResidenceRecord(recordId, payload) {
    if (!isMockMode()) {
      const response = await request(`/residence-records/${recordId}`, {
        method: 'PUT',
        body: JSON.stringify({
          startDate: payload.startDate,
          endDate: payload.endDate || null,
          address: payload.address?.trim() || null,
          reason: payload.reason?.trim() || null,
        }),
      });
      return mapResidenceRecord(response?.data ?? response);
    }
    await delay();
    const db = getMockDb();
    const idx = (db.residenceRecords || []).findIndex((r) => r.id === recordId);
    if (idx === -1) throw new ApiError(404, 'Không tìm thấy hồ sơ.');

    const current = db.residenceRecords[idx];
    const startDate = payload.startDate ?? current.startDate;
    const endDate = payload.endDate ?? current.endDate;
    if (startDate > endDate) {
      throw new ApiError(400, 'Ngày bắt đầu không được lớn hơn ngày kết thúc.');
    }

    const updated = {
      ...current,
      ...payload,
      startDate,
      endDate,
      reason: (payload.reason ?? current.reason).trim(),
    };
    db.residenceRecords[idx] = updated;
    saveMockDb(db);
    return updated;
  },

  // UC19: DELETE /residence-records/{recordId}
  async cancelResidenceRecord(recordId) {
    if (!isMockMode()) {
      const response = await request(`/residence-records/${recordId}/end`, { method: 'PUT' });
      return mapResidenceRecord(response?.data ?? response);
    }
    await delay();
    const db = getMockDb();
    const idx = (db.residenceRecords || []).findIndex((r) => r.id === recordId);
    if (idx === -1) throw new ApiError(404, 'Không tìm thấy hồ sơ.');

    db.residenceRecords[idx] = {
      ...db.residenceRecords[idx],
      status: 'CANCELLED',
    };
    saveMockDb(db);
    return db.residenceRecords[idx];
  },
};
