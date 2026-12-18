import { api } from "@/lib/api";

function extractData(response) {
  return response?.data || response || {};
}

export async function getAdminOrders(params = {}) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });

  const response = await api.get(`/api/admin/orders${query.toString() ? `?${query}` : ""}`);
  const data = extractData(response);

  return {
    orders: data?.orders || data?.data?.orders || [],
    pagination: data?.pagination || data?.data?.pagination || null,
    total: data?.total || data?.data?.total || 0,
    page: data?.page || data?.data?.page || 1,
    pages: data?.pages || data?.data?.pages || 1,
  };
}

export async function getAdminOrdersStats() {
  const response = await api.get("/api/admin/orders/stats");
  const data = extractData(response);

  return data?.stats || data?.data?.stats || data?.data || data;
}

export async function getAdminOrderDetails(orderId) {
  if (!orderId) throw new Error("شناسه سفارش نامعتبر است");

  const response = await api.get(`/api/admin/orders/${orderId}`);
  const data = extractData(response);

  return data?.order || data?.data?.order || data?.data || data;
}

export async function updateAdminOrderStatus(orderId, payload) {
  if (!orderId) throw new Error("شناسه سفارش نامعتبر است");

  const response = await api.patch(`/api/admin/orders/${orderId}/status`, payload);
  const data = extractData(response);

  return data?.order || data?.data?.order || data;
}

export async function updateAdminOrderPayment(orderId, payload) {
  if (!orderId) throw new Error("شناسه سفارش نامعتبر است");

  const response = await api.patch(`/api/admin/orders/${orderId}/payment`, payload);
  const data = extractData(response);

  return data?.order || data?.data?.order || data;
}

export async function updateAdminShipping(orderId, payload) {
  if (!orderId) throw new Error("شناسه سفارش نامعتبر است");

  const response = await api.patch(`/api/admin/orders/${orderId}/shipping`, payload);
  const data = extractData(response);

  return data?.order || data?.data?.order || data;
}

export async function updateAdminOrderNote(orderId, adminNote) {
  if (!orderId) throw new Error("شناسه سفارش نامعتبر است");

  const response = await api.patch(`/api/admin/orders/${orderId}/note`, {
    adminNote,
  });

  const data = extractData(response);
  return data?.order || data?.data?.order || data;
}
