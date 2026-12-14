import { ApiError, buildQueryString, isMockMode, paginateList, request } from './apiClient';
import { formatAdminLabel, getStoredUser } from './authService';
import { getMockDb, saveMockDb } from './mockDatabase';

const delay = (ms = 200) => new Promise((r) => setTimeout(r, ms));
const unwrap = (response) => response?.data ?? response;

const sanitizeAccountForView = (u, successorId) => ({
  id: u.id,
  username: u.username,
  fullName: u.fullName,
  gender: u.gender,
  cccd: u.cccd,
  email: u.email,
  phone: u.phone,
  role: u.role,
  status: u.status,
  isSuccessor: u.id === successorId || Boolean(u.isSuccessor),
  createdAt: u.createdAt,
  createdBy: u.createdBy,
});

const requireRootAdminMock = () => {
  const user = getStoredUser();
  if (!user || user.role !== 'ADMIN_ROOT') {
    throw new ApiError(403, 'Chỉ tài khoản ADMIN_ROOT mới có quyền thực hiện thao tác này.');
  }
  return user;
};

export const adminSuccessionService = {
  // UC06: GET /admin-accounts
  async listAdminAccounts(params = {}) {
    if (!isMockMode()) {
      return request(`/admin-management/admins${buildQueryString(params)}`);
    }
    await delay();
    requireRootAdminMock();
    const db = getMockDb();
    const successorId = db.successionConfig?.successorId;
    const q = (params.keyword || '').trim().toLowerCase();
    const role = params.role || '';
    const status = params.status || '';
    const isSuccessorFilter = params.isSuccessor || '';

    const items = (db.users || [])
      .map((u) => sanitizeAccountForView(u, successorId))
      .filter((u) => {
        const mQ =
          !q ||
          u.username.toLowerCase().includes(q) ||
          u.fullName.toLowerCase().includes(q) ||
          u.id.toLowerCase().includes(q);
        const mRole = !role || u.role === role;
        const mStatus = !status || u.status === status;
        const mSucc =
          !isSuccessorFilter ||
          (isSuccessorFilter === 'YES' && u.isSuccessor) ||
          (isSuccessorFilter === 'NO' && !u.isSuccessor);
        return mQ && mRole && mStatus && mSucc;
      });

    return paginateList(items, params.page || 0, params.size || 5);
  },

  // UC06: GET /admin-accounts/{userId}
  async getAdminAccountDetail(userId) {
    if (!isMockMode()) {
      return request(`/admin-accounts/${userId}`);
    }
    await delay(140);
    requireRootAdminMock();
    const db = getMockDb();
    const found = (db.users || []).find((u) => u.id === userId);
    if (!found) throw new ApiError(404, 'Không tìm thấy tài khoản.');
    return sanitizeAccountForView(found, db.successionConfig?.successorId);
  },

  // UC05: POST /admin-accounts
  async createAdminAccount(payload) {
    if (!isMockMode()) {
      return request('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          username: payload.username.trim(),
          fullName: payload.fullName.trim(),
          email: payload.email?.trim() || null,
          phone: payload.phone?.trim() || null,
          citizenId: payload.cccd?.trim() || null,
          password: payload.password,
          confirmPassword: payload.confirmPassword,
        }),
      });
    }
    await delay();
    const rootUser = requireRootAdminMock();
    const db = getMockDb();
    const uname = (payload.username || '').trim();
    const cccd = (payload.cccd || '').trim();
    if (!uname || !payload.password || !payload.fullName?.trim() || !cccd) {
      throw new ApiError(400, 'Vui lòng nhập đầy đủ Username, Password, Họ tên và số CCCD.');
    }
    if ((db.users || []).some((u) => u.username.toLowerCase() === uname.toLowerCase())) {
      throw new ApiError(409, `Tên đăng nhập "${uname}" đã tồn tại.`);
    }
    if ((db.users || []).some((u) => u.cccd && u.cccd === cccd)) {
      throw new ApiError(409, `Số CCCD "${cccd}" đã tồn tại trong hệ thống.`);
    }

    const nextNum = (db.users?.length || 0) + 1;
    const newAccount = {
      id: `USR-${String(nextNum).padStart(4, '0')}`,
      username: uname,
      password: payload.password,
      fullName: payload.fullName.trim(),
      gender: payload.gender || 'Nam',
      cccd,
      email: (payload.email || '').trim(),
      phone: (payload.phone || '').trim(),
      role: 'ADMIN',
      status: 'ACTIVE',
      isSuccessor: false,
      createdAt: new Date().toISOString(),
      createdBy: rootUser.username,
    };

    db.users.unshift(newAccount);
    saveMockDb(db);
    return sanitizeAccountForView(newAccount, db.successionConfig?.successorId);
  },

  // UC06: PATCH /admin-accounts/{userId}
  async updateAdminAccount(userId, payload) {
    if (!isMockMode()) {
      return request(`/admin-accounts/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    }
    await delay();
    requireRootAdminMock();
    const db = getMockDb();
    const idx = (db.users || []).findIndex((u) => u.id === userId);
    if (idx === -1) throw new ApiError(404, 'Không tìm thấy tài khoản Admin.');

    const target = db.users[idx];
    const fullName = (payload.fullName ?? target.fullName ?? '').trim();
    const cccd = (payload.cccd ?? target.cccd ?? '').trim();
    if (!fullName || !cccd) {
      throw new ApiError(400, 'Họ và tên cùng số CCCD không được để trống.');
    }
    if ((db.users || []).some((u, i) => i !== idx && u.cccd && u.cccd === cccd)) {
      throw new ApiError(409, `Số CCCD "${cccd}" đã thuộc về một tài khoản khác.`);
    }

    const nextStatus = payload.status || target.status;
    if (!['ACTIVE', 'INACTIVE', 'LOCKED'].includes(nextStatus)) {
      throw new ApiError(400, 'Trạng thái tài khoản không hợp lệ.');
    }
    if (target.role === 'ADMIN_ROOT' && nextStatus !== 'ACTIVE') {
      throw new ApiError(422, 'Không thể khóa hoặc vô hiệu hóa tài khoản ADMIN_ROOT hiện tại.');
    }
    if (
      (db.successionConfig?.successorId === target.id || target.isSuccessor) &&
      nextStatus !== 'ACTIVE'
    ) {
      throw new ApiError(
        409,
        `Tài khoản này đang được chỉ định làm Admin kế nhiệm. Vui lòng thay đổi người kế nhiệm trước khi chuyển trạng thái sang ${nextStatus}.`
      );
    }

    const updated = {
      ...target,
      fullName,
      email: (payload.email ?? target.email ?? '').trim(),
      phone: (payload.phone ?? target.phone ?? '').trim(),
      cccd,
      gender: payload.gender || target.gender || 'Nam',
      status: nextStatus,
    };

    db.users[idx] = updated;
    saveMockDb(db);
    return sanitizeAccountForView(updated, db.successionConfig?.successorId);
  },

  // UC07: DELETE /admin-accounts/{userId}
  async deactivateAdminAccount(userId) {
    if (!isMockMode()) {
      return request(`/admin-accounts/${userId}`, { method: 'DELETE' });
    }
    await delay();
    requireRootAdminMock();
    const db = getMockDb();
    const idx = (db.users || []).findIndex((u) => u.id === userId);
    if (idx === -1) throw new ApiError(404, 'Không tìm thấy tài khoản Admin.');

    const target = db.users[idx];
    if (target.role === 'ADMIN_ROOT') {
      throw new ApiError(422, 'Không thể vô hiệu hóa tài khoản ADMIN_ROOT hiện tại.');
    }
    if (db.successionConfig?.successorId === target.id || target.isSuccessor) {
      throw new ApiError(
        409,
        'Tài khoản này đang được chỉ định làm Admin kế nhiệm. Vui lòng thay đổi người kế nhiệm trước khi vô hiệu hóa.'
      );
    }

    db.users[idx] = { ...target, status: 'INACTIVE' };
    saveMockDb(db);
    return sanitizeAccountForView(db.users[idx], db.successionConfig?.successorId);
  },

  // UC08: GET /succession/eligible-admins
  async getEligibleAdmins() {
    if (!isMockMode()) {
      return unwrap(await request('/succession/eligible-admins'));
    }
    await delay(140);
    requireRootAdminMock();
    const db = getMockDb();
    const successorId = db.successionConfig?.successorId;
    return (db.users || [])
      .filter((u) => u.role === 'ADMIN' && u.status === 'ACTIVE')
      .map((u) => sanitizeAccountForView(u, successorId));
  },

  // UC08: GET /succession/current
  async getCurrentSuccession() {
    if (!isMockMode()) {
      return unwrap(await request('/succession/current'));
    }
    await delay(140);
    requireRootAdminMock();
    const db = getMockDb();
    const cfg = db.successionConfig;
    const rootAdmin = (db.users || []).find((u) => u.id === cfg.rootAdminId);
    const successor = (db.users || []).find((u) => u.id === cfg.successorId);
    return {
      rootAdmin: rootAdmin ? sanitizeAccountForView(rootAdmin, cfg.successorId) : null,
      successor: successor ? sanitizeAccountForView(successor, cfg.successorId) : null,
      lastConfirmedAt: cfg.lastConfirmedAt,
      designatedAt: cfg.designatedAt,
      designatedBy: cfg.designatedBy,
    };
  },

  // UC08: PUT /succession/successor
  async designateSuccessor(successorId) {
    if (!isMockMode()) {
      return unwrap(await request('/succession/successor', {
        method: 'PUT',
        body: JSON.stringify({ successorId: Number(successorId) }),
      }));
    }
    await delay(220);
    const rootUser = requireRootAdminMock();
    const db = getMockDb();
    const target = (db.users || []).find((u) => u.id === successorId);
    if (!target) throw new ApiError(404, 'Tài khoản được chọn không tồn tại.');
    if (target.role !== 'ADMIN' || target.status !== 'ACTIVE') {
      throw new ApiError(422, 'Chỉ tài khoản ADMIN đang ở trạng thái ACTIVE mới đủ điều kiện kế nhiệm.');
    }

    db.users = db.users.map((u) => ({
      ...u,
      isSuccessor: u.id === target.id,
    }));
    db.successionConfig = {
      ...db.successionConfig,
      successorId: target.id,
      designatedAt: new Date().toISOString(),
      designatedBy: formatAdminLabel(rootUser),
    };
    saveMockDb(db);
    return sanitizeAccountForView(target, target.id);
  },

  // UC09: POST /succession/reports
  async submitInspectionReport(content) {
    if (!content?.trim()) {
      throw new ApiError(400, 'Vui lòng nhập nội dung báo cáo kiểm tra.');
    }
    if (!isMockMode()) {
      return unwrap(await request('/succession/reports', {
        method: 'POST',
        body: JSON.stringify({ content: content.trim() }),
      }));
    }
    await delay(220);
    const current = getStoredUser();
    if (!current || current.role !== 'ADMIN') {
      throw new ApiError(403, 'Chức năng gửi báo cáo kiểm tra dành cho tài khoản ADMIN.');
    }

    const db = getMockDb();
    const rootAdmin = (db.users || []).find((u) => u.id === db.successionConfig?.rootAdminId);
    const nextNum = 25 + (db.successionReports?.length || 0);
    const newReport = {
      id: `BC-${String(nextNum).padStart(3, '0')}`,
      senderId: current.id,
      senderName: formatAdminLabel(current),
      rootAdminId: rootAdmin?.id || '',
      rootAdminName: rootAdmin ? formatAdminLabel(rootAdmin) : 'RootAdmin',
      sentAt: new Date().toISOString(),
      content: content.trim(),
      status: 'PENDING',
      confirmedAt: null,
      confirmedBy: null,
    };

    db.successionReports.unshift(newReport);
    saveMockDb(db);
    return newReport;
  },

  // UC10: GET /succession/reports
  async listInspectionReports(params = {}) {
    if (!isMockMode()) {
      return unwrap(await request(`/succession/reports${buildQueryString(params)}`));
    }
    await delay(160);
    const current = getStoredUser();
    const db = getMockDb();
    let list = [...(db.successionReports || [])];
    if (current?.role === 'ADMIN') {
      list = list.filter((r) => r.senderId === current.id || r.senderName.includes(current.username));
    }
    if (params.status) {
      list = list.filter((r) => r.status === params.status);
    }
    return paginateList(list, params.page || 0, params.size || 5);
  },

  // UC10: GET /succession/reports/{reportId}
  async getInspectionReportDetail(reportId) {
    if (!isMockMode()) {
      return unwrap(await request(`/succession/reports/${reportId}`));
    }
    await delay(120);
    const found = (getMockDb().successionReports || []).find((r) => r.id === reportId);
    if (!found) throw new ApiError(404, 'Không tìm thấy báo cáo kiểm tra.');
    return found;
  },

  // UC10: POST /succession/reports/{reportId}/confirm
  async confirmInspectionReport(reportId) {
    if (!isMockMode()) {
      return unwrap(await request(`/succession/reports/${reportId}/confirm`, { method: 'POST' }));
    }
    await delay(220);
    const rootUser = requireRootAdminMock();
    const db = getMockDb();
    const idx = (db.successionReports || []).findIndex((r) => r.id === reportId);
    if (idx === -1) throw new ApiError(404, 'Không tìm thấy báo cáo kiểm tra.');
    if (db.successionReports[idx].status !== 'PENDING') {
      throw new ApiError(409, 'Báo cáo này không ở trạng thái chờ xác nhận.');
    }

    const nowIso = new Date().toISOString();
    db.successionReports[idx] = {
      ...db.successionReports[idx],
      status: 'CONFIRMED',
      confirmedAt: nowIso,
      confirmedBy: formatAdminLabel(rootUser),
    };
    db.successionConfig = {
      ...db.successionConfig,
      lastConfirmedAt: nowIso,
    };
    saveMockDb(db);
    return db.successionReports[idx];
  },

  // UC11: GET /succession/status (filtered by role!)
  async getSuccessionStatus() {
    if (!isMockMode()) {
      return unwrap(await request('/succession/status'));
    }
    await delay(160);
    const current = getStoredUser();
    const db = getMockDb();
    const cfg = db.successionConfig;
    const rootAdmin = (db.users || []).find((u) => u.id === cfg.rootAdminId);
    const successor = (db.users || []).find((u) => u.id === cfg.successorId);

    const lastDate = new Date(cfg.lastConfirmedAt);
    const nextDue = new Date(lastDate.getTime() + 7 * 24 * 60 * 60 * 1000);
    const diffMs = nextDue.getTime() - Date.now();
    const pendingCount = (db.successionReports || []).filter((r) => r.status === 'PENDING').length;

    let heartbeatStatus = 'Đang hoạt động';
    if (diffMs <= 0) heartbeatStatus = 'Quá hạn';
    else if (pendingCount > 0) heartbeatStatus = 'Chờ xác nhận';

    const progressPercent = Math.max(0, Math.min(100, Math.round((diffMs / (7 * 24 * 60 * 60 * 1000)) * 100)));

    const payload = {
      rootAdmin: rootAdmin
        ? {
            id: rootAdmin.id,
            fullName: rootAdmin.fullName,
            username: rootAdmin.username,
            role: rootAdmin.role,
          }
        : null,
      lastConfirmedAt: cfg.lastConfirmedAt,
      nextConfirmDueAt: nextDue.toISOString(),
      remainingMs: Math.max(0, diffMs),
      progressPercent,
      heartbeatStatus,
    };

    // UC08 / UC11 privacy rule: ONLY ADMIN_ROOT sees designated successor!
    if (current?.role === 'ADMIN_ROOT') {
      payload.successor = successor
        ? sanitizeAccountForView(successor, cfg.successorId)
        : null;
      payload.designatedAt = cfg.designatedAt;
      payload.designatedBy = cfg.designatedBy;
    }

    return payload;
  },

  // UC11: GET /succession/transfer-history
  async getTransferHistory() {
    if (!isMockMode()) {
      return unwrap(await request('/succession/transfer-history'));
    }
    await delay(140);
    return [...(getMockDb().transferHistory || [])];
  },
};
