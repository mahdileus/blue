import { api } from "@/lib/api";

export async function createOrder(data) {
  const response = await api.post("/api/orders", data);
  const result = response?.data || response;

  return result?.order || result;
}

export async function getMyOrders(params = {}) {
  const response = await api.get("/api/orders", params);
  return response;
}

export async function getOrderDetails(orderId) {
  if (!orderId) {
    throw new Error("شناسه سفارش نامعتبر است");
  }

  const response = await api.get(`/api/orders/${orderId}`);
  const data = response?.data || response;

  return data?.order || data?.data?.order || data?.data || data;
}

export async function cancelMyOrder(orderId, data = {}) {
  const response = await api.patch(`/api/orders/${orderId}/cancel`, data);
  const result = response?.data || response;

  return result?.order || result;
}
