import { api } from '@/lib/api';

export async function initPayment({ orderId, gateway = 'zibal' }) {
  if (!orderId) {
    throw new Error('شناسه سفارش نامعتبر است');
  }

  const response = await api.post('/api/payments/init', {
    orderId,
    gateway,
  });

  return response?.data || response;
}
