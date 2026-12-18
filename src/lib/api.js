// کمکی برای ساخت URL با query params
export function buildUrl(path, params) {
  if (!params) return path;

  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, String(value));
    }
  });

  const queryString = searchParams.toString();
  return queryString ? `${path}?${queryString}` : path;
}

// کمکی برای handle کردن response
export async function handleResponse(response) {
  const text = await response.text();
  let data = null;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }

  if (!response.ok) {
    console.error("API ERROR RESPONSE:", {
      url: response.url,
      status: response.status,
      statusText: response.statusText,
      data,
    });

    const error = new Error(
      data?.error || data?.message || response.statusText || "خطا در درخواست"
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}


// کمکی برای درخواست‌های API
export async function apiRequest(url, options = {}) {
  const isFormData = options?.body instanceof FormData;

  const response = await fetch(url, {
    credentials: 'include',
    ...options,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...options?.headers,
    },
  });

  return handleResponse(response);
}

// API helper object
export const api = {
  get: (url, params, options = {}) => {
    const fullUrl = buildUrl(url, params);
    return apiRequest(fullUrl, {
      method: 'GET',
      ...options,
    });
  },

  post: (url, data, options = {}) => {
    return apiRequest(url, {
      method: 'POST',
      body: data instanceof FormData ? data : JSON.stringify(data),
      ...options,
    });
  },

  put: (url, data, options = {}) => {
    return apiRequest(url, {
      method: 'PUT',
      body: data instanceof FormData ? data : JSON.stringify(data),
      ...options,
    });
  },

  patch: (url, data, options = {}) => {
    return apiRequest(url, {
      method: 'PATCH',
      body: data instanceof FormData ? data : JSON.stringify(data),
      ...options,
    });
  },

  delete: (url, data, options = {}) => {
    return apiRequest(url, {
      method: 'DELETE',
      body: data ? JSON.stringify(data) : undefined,
      ...options,
    });
  },
};
