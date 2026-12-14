import { ApiError, isMockMode, request } from './apiClient';
import { getMockDb, saveMockDb } from './mockDatabase';

const TOKEN_KEYS = ['bluemoon_access_token', 'accessToken', 'token', 'jwt'];
const USER_KEYS = ['bluemoon_current_user', 'currentUser', 'user', 'authUser'];

export const MOCK_ADMIN_ACCOUNTS = [
  {
    id: 'USR-0001',
    username: 'admin_root',
    password: '123',
    fullName: 'Nguyễn Minh Quân',
    email: 'quan.nm@bluemoon.vn',
    role: 'ADMIN_ROOT',
    status: 'ACTIVE',
  },
  {
    id: 'USR-0002',
    username: 'admin02',
    password: '123',
    fullName: 'Trần Thu Hà',
    email: 'ha.tt@bluemoon.vn',
    role: 'ADMIN',
    status: 'ACTIVE',
  },
  {
    id: 'USR-0003',
    username: 'admin03',
    password: '123',
    fullName: 'Vũ Quốc Bảo',
    email: 'bao.vq@bluemoon.vn',
    role: 'ADMIN',
    status: 'ACTIVE',
  },
];

export function computeInitials(fullName, username) {
  const source = (fullName || username || 'AD').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function normalizeUser(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const username = raw.username || raw.userName || raw.sub || '';
  const fullName = raw.fullName || raw.hoTen || raw.name || username;
  if (!username && !fullName) return null;

  const role =
    raw.role ||
    raw.vaiTro ||
    (Array.isArray(raw.roles) && raw.roles.length > 0 ? raw.roles[0] : null) ||
    'ADMIN';

  return {
    id: raw.id || raw.adminId || raw.userId || raw.accountId || '',
    username,
    fullName,
    gender: raw.gender || 'Nam',
    cccd: raw.cccd || '',
    email: raw.email || '',
    phone: raw.phone || raw.phoneNumber || '',
    role,
    status: raw.status || 'ACTIVE',
    createdAt: raw.createdAt || '',
    initials: computeInitials(fullName, username),
  };
}

export function formatAdminLabel(user) {
  if (!user) return 'Admin';
  if (user.fullName && user.username && user.fullName !== user.username) {
    return `${user.fullName} (${user.username})`;
  }
  return user.fullName || user.username || 'Admin';
}

export function getStoredAccessToken() {
  for (const key of TOKEN_KEYS) {
    const val = localStorage.getItem(key) || sessionStorage.getItem(key);
    if (val) return val;
  }
  return null;
}

export function getStoredUser() {
  for (const key of USER_KEYS) {
    const raw = localStorage.getItem(key) || sessionStorage.getItem(key);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        const normalized = normalizeUser(parsed);
        if (normalized) return normalized;
      } catch {
        // ignore invalid JSON
      }
    }
  }
  return null;
}

export function saveAuthSession({ token, user }) {
  if (token) {
    localStorage.setItem('bluemoon_access_token', token);
  }
  if (user) {
    const normalized = normalizeUser(user);
    localStorage.setItem('bluemoon_current_user', JSON.stringify(normalized));
  }
  window.dispatchEvent(new CustomEvent('bluemoon:auth-changed'));
}

export function clearAuthSession() {
  TOKEN_KEYS.forEach((k) => {
    localStorage.removeItem(k);
    sessionStorage.removeItem(k);
  });
  USER_KEYS.forEach((k) => {
    localStorage.removeItem(k);
    sessionStorage.removeItem(k);
  });
  window.dispatchEvent(new CustomEvent('bluemoon:auth-changed'));
}

const delay = (ms = 220) => new Promise((r) => setTimeout(r, ms));

export const authService = {
  async fetchCurrentUser() {
    if (!isMockMode()) {
      const token = getStoredAccessToken();
      if (!token) {
        return getStoredUser();
      }
      try {
        const data = await request('/auth/me');
        //const user = normalizeUser(data?.user || data);

        const responseData = data?.data || data;

        const user = normalizeUser(responseData?.admin || responseData?.user || responseData?.account || responseData);
        if (user) {
          localStorage.setItem('bluemoon_current_user', JSON.stringify(user));
        }
        return user;
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          const me = await request('/users/me');
          const responseData = me?.data || me;
          const user = normalizeUser(responseData?.admin || responseData?.user || responseData?.account || responseData);
          if (user) {
            localStorage.setItem('bluemoon_current_user', JSON.stringify(user));
          }
          return user;
        }
        if (err instanceof ApiError && err.status === 401) {
          clearAuthSession();
          return null;
        }
        return getStoredUser();
      }
    }

    const stored = getStoredUser();
    if (!stored) return null;
    const db = getMockDb();
    const fresh = (db.users || []).find(
      (u) => u.id === stored.id || u.username.toLowerCase() === stored.username.toLowerCase()
    );
    if (!fresh) return stored;
    if (fresh.status !== 'ACTIVE') {
      clearAuthSession();
      return null;
    }
    return normalizeUser(fresh);
  },

  // UC01: POST /auth/login
  async login({ username, password }) {
    const trimmedUsername = (username || '').trim();
    if (!trimmedUsername || !password) {
      throw new ApiError(400, 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
    }

    if (!isMockMode()) {
      const res = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: trimmedUsername, password }),
      });

      // Lấy dữ liệu bên trong ApiResponse.data
      const responseData = res?.data || res;

      const token = responseData?.accessToken || responseData?.token || responseData?.jwt || null;
      let user = normalizeUser(responseData?.user || responseData?.account || responseData?.admin || null);

      if (token) {
        localStorage.setItem('bluemoon_access_token', token);
      }
      if (!user && token) {
        user = await this.fetchCurrentUser();
      }

      if (!user)
      {
        throw new ApiError(500, "Đăng nhập thành công nhưng không thể đọc thông tin tài khoản.")
      }
      saveAuthSession({ token, user });
      return user;
    }

    await delay(240);
    const db = getMockDb();
    const found = (db.users || []).find(
      (acc) => acc.username.toLowerCase() === trimmedUsername.toLowerCase()
    );

    if (!found || found.password !== password) {
      throw new ApiError(401, 'Tài khoản hoặc mật khẩu không chính xác.');
    }
    if (found.status === 'LOCKED') {
      throw new ApiError(403, 'Tài khoản bị khóa. Vui lòng liên hệ RootAdmin hệ thống.');
    }
    if (found.status !== 'ACTIVE') {
      throw new ApiError(403, 'Tài khoản không hoạt động.');
    }

    const user = normalizeUser(found);
    saveAuthSession({ token: `mock-jwt-${found.username}`, user });
    return user;
  },

  // UC01: POST /auth/password-reset/request
  async requestPasswordReset({ username, cccd }) {
    const trimmedUser = (username || '').trim();
    const trimmedCccd = (cccd || '').trim();
    if (!trimmedUser || !trimmedCccd) {
      throw new ApiError(400, 'Vui lòng nhập đầy đủ Username và số CCCD.');
    }

    if (!isMockMode()) {
      return request('/auth/password-reset/request', {
        method: 'POST',
        body: JSON.stringify({ username: trimmedUser, cccd: trimmedCccd }),
      });
    }

    await delay(240);
    const db = getMockDb();
    const found = (db.users || []).find(
      (u) => u.username.toLowerCase() === trimmedUser.toLowerCase() && u.cccd === trimmedCccd
    );
    if (!found) {
      throw new ApiError(404, 'Thông tin xác thực không chính xác hoặc không khớp. Vui lòng kiểm tra lại Username và CCCD.');
    }
    if (found.status !== 'ACTIVE') {
      throw new ApiError(403, 'Tài khoản không đủ điều kiện khôi phục mật khẩu do đang bị khóa hoặc ngừng hoạt động.');
    }

    const resetToken = `RST-${Date.now().toString(36).toUpperCase()}`;
    db.passwordResetTokens = db.passwordResetTokens || {};
    db.passwordResetTokens[resetToken] = {
      userId: found.id,
      username: found.username,
      expiresAt: Date.now() + 5 * 60 * 1000,
      used: false,
    };
    saveMockDb(db);
    return { resetToken, expiresInSeconds: 300 };
  },

  // UC01: POST /auth/password-reset/confirm
  async confirmPasswordReset({ resetToken, newPassword, confirmPassword }) {
    if (!newPassword || !confirmPassword) {
      throw new ApiError(400, 'Vui lòng nhập đầy đủ mật khẩu mới và xác nhận mật khẩu.');
    }
    if (newPassword !== confirmPassword) {
      throw new ApiError(400, 'Mật khẩu xác nhận không trùng khớp.');
    }
    if (newPassword.length < 6) {
      throw new ApiError(400, 'Mật khẩu mới phải có tối thiểu 6 ký tự.');
    }

    if (!isMockMode()) {
      return request('/auth/password-reset/confirm', {
        method: 'POST',
        body: JSON.stringify({ token: resetToken, newPassword, confirmPassword }),
      });
    }

    await delay(240);
    const db = getMockDb();
    const entry = db.passwordResetTokens?.[resetToken];
    if (!entry || entry.used) {
      throw new ApiError(410, 'Phiên xác thực không hợp lệ hoặc đã được sử dụng.');
    }
    if (Date.now() > entry.expiresAt) {
      throw new ApiError(410, 'Phiên xác thực đã hết hạn.');
    }

    const idx = db.users.findIndex((u) => u.id === entry.userId);
    if (idx === -1) {
      throw new ApiError(404, 'Tài khoản không tồn tại.');
    }

    db.users[idx] = { ...db.users[idx], password: newPassword };
    entry.used = true;
    saveMockDb(db);
    return { message: 'Đặt lại mật khẩu thành công.' };
  },

  // UC02: POST /auth/logout
  async logout() {
    if (!isMockMode()) {
      try {
        await request('/auth/logout', { method: 'POST' });
      } catch {
        // Always clear client session even if server token already expired
      }
    }
    clearAuthSession();
  },

  // UC03: GET /users/me
  async getMyProfile() {
    if (!isMockMode()) {
      const data = await request('/users/me');
      return normalizeUser(data?.user || data);
    }
    await delay(140);
    const current = getStoredUser();
    if (!current) throw new ApiError(401, 'Chưa đăng nhập.');
    const db = getMockDb();
    const found = (db.users || []).find((u) => u.id === current.id || u.username === current.username);
    if (!found) throw new ApiError(404, 'Không tìm thấy thông tin tài khoản.');
    return normalizeUser(found);
  },

  // UC03: PATCH /users/me
  async updateMyProfile({ fullName, email, phone }) {
    if (!fullName?.trim()) {
      throw new ApiError(400, 'Họ và tên không được để trống.');
    }
    if (!isMockMode()) {
      const data = await request('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: (email || '').trim(),
          phone: (phone || '').trim(),
        }),
      });
      const updated = normalizeUser(data?.user || data);
      if (updated) saveAuthSession({ user: updated });
      return updated;
    }

    await delay(200);
    const current = getStoredUser();
    if (!current) throw new ApiError(401, 'Chưa đăng nhập.');
    const db = getMockDb();
    const idx = db.users.findIndex((u) => u.id === current.id || u.username === current.username);
    if (idx === -1) throw new ApiError(404, 'Không tìm thấy tài khoản.');

    db.users[idx] = {
      ...db.users[idx],
      fullName: fullName.trim(),
      email: (email || '').trim(),
      phone: (phone || '').trim(),
    };
    saveMockDb(db);
    const normalized = normalizeUser(db.users[idx]);
    saveAuthSession({ user: normalized });
    return normalized;
  },

  // UC04: PATCH /users/me/password
  async changeMyPassword({ currentPassword, newPassword, confirmPassword }) {
    if (!currentPassword || !newPassword || !confirmPassword) {
      throw new ApiError(400, 'Vui lòng nhập đầy đủ các trường mật khẩu.');
    }
    if (newPassword !== confirmPassword) {
      throw new ApiError(400, 'Mật khẩu xác nhận không trùng khớp.');
    }
    if (newPassword.length < 6) {
      throw new ApiError(400, 'Mật khẩu mới không đạt yêu cầu (tối thiểu 6 ký tự).');
    }

    if (!isMockMode()) {
      return request('/users/me/password', {
        method: 'PATCH',
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
    }

    await delay(220);
    const current = getStoredUser();
    if (!current) throw new ApiError(401, 'Chưa đăng nhập.');
    const db = getMockDb();
    const idx = db.users.findIndex((u) => u.id === current.id || u.username === current.username);
    if (idx === -1) throw new ApiError(404, 'Không tìm thấy tài khoản.');

    if (db.users[idx].password !== currentPassword) {
      throw new ApiError(400, 'Mật khẩu hiện tại không đúng.');
    }

    db.users[idx] = { ...db.users[idx], password: newPassword };
    saveMockDb(db);
    return { message: 'Đổi mật khẩu thành công.' };
  },
};
