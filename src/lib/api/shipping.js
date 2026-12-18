import { api } from '@/lib/api';

export async function getShippingMethods() {
  const res = await api.get('/api/shipping/methods');
  return res.data;
}
