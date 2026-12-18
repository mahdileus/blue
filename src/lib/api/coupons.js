import { api } from '@/lib/api';

export function validateCoupon(data) {
  return api.post('/api/coupons/validate', data);
}
