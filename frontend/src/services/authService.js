import { ApiError, isMockMode, request } from './apiClient';

const TOKEN_KEYS = ['bluemoon_access_token', 'accessToken', 'token', 'jwt'];
const USER_KEYS = ['bluemoon_current_user', 'currentUser', 'user', 'authUser'];

export const MOCK_ADMIN_ACCOUNTS = [
  {
    id: 'USR-0001',
    username: 'root_admin',
    password: '123',
    fullName: 'Nguyễn Minh Quân',
    email: 'quan.nm@bluemoon.vn',
    role: 'ROOT_ADMIN',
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
    id: raw.id || raw.userId || raw.accountId || '',
    username,
    fullName,
    email: raw.email || '',
    phone: raw.phone || raw.phoneNumber || '',
    role,
    status: raw.status || 'ACTIVE',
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

export const authService = {
  async fetchCurrentUser() {
    if (!isMockMode()) {
      const token = getStoredAccessToken();
      if (!token) {
        return getStoredUser();
      }
      try {
        const data = await request('/auth/me');
        const user = normalizeUser(data?.user || data);
        if (user) {
          localStorage.setItem('bluemoon_current_user', JSON.stringify(user));
        }
        return user;
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          const me = await request('/users/me');
          const user = normalizeUser(me?.user || me);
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

    return getStoredUser();
  },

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

      const token = res?.accessToken || res?.token || res?.jwt || null;
      let user = normalizeUser(res?.user || res?.account || res);

      if (token) {
        localStorage.setItem('bluemoon_access_token', token);
      }
      if (!user && token) {
        user = await this.fetchCurrentUser();
      }
      saveAuthSession({ token, user });
      return user;
    }

    // Mock mode authentication
    await new Promise((r) => setTimeout(r, 250));
    const found = MOCK_ADMIN_ACCOUNTS.find(
      (acc) => acc.username.toLowerCase() === trimmedUsername.toLowerCase()
    );

    if (!found || found.password !== password) {
      throw new ApiError(401, 'Tài khoản hoặc mật khẩu không chính xác.');
    }
    if (found.status !== 'ACTIVE') {
      throw new ApiError(403, 'Tài khoản không hoạt động hoặc đã bị khóa.');
    }

    const user = normalizeUser(found);
    saveAuthSession({ token: `mock-jwt-${found.username}`, user });
    return user;
  },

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
};
