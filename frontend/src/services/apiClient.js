const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || '/api/v1';

export const isMockMode = () => {
  const stored = localStorage.getItem('bluemoon_api_mode');
  if (stored === 'live') return false;
  if (stored === 'mock') return true;
  return import.meta.env?.VITE_USE_MOCK !== 'false';
};

export const setApiMode = (mode) => {
  localStorage.setItem('bluemoon_api_mode', mode);
};

export const buildQueryString = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.append(key, String(value));
    }
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
};

export class ApiError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export async function request(endpoint, options = {}) {
  const token =
    localStorage.getItem('bluemoon_access_token') ||
    localStorage.getItem('accessToken') ||
    localStorage.getItem('token') ||
    sessionStorage.getItem('bluemoon_access_token') ||
    sessionStorage.getItem('accessToken');

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && !endpoint.startsWith('/auth/login')) {
    window.dispatchEvent(new CustomEvent('bluemoon:unauthorized'));
  }

  if (response.status === 204) {
    return null;
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json();
  } else {
    const text = await response.text();
    payload = text ? { message: text } : null;
  }

  if (!response.ok) {
    throw new ApiError(
      response.status,
      payload?.message || `Lỗi hệ thống (${response.status})`,
      payload
    );
  }

  return payload;
}

export const paginateList = (items, page = 0, size = 10) => {
  const safePage = Math.max(0, Number(page) || 0);
  const safeSize = Math.max(1, Number(size) || 10);
  const totalElements = items.length;
  const totalPages = Math.max(1, Math.ceil(totalElements / safeSize));
  const start = safePage * safeSize;
  const content = items.slice(start, start + safeSize);

  return {
    content,
    page: safePage,
    size: safeSize,
    totalElements,
    totalPages,
  };
};
