import { api } from '@/lib/api';

export function getCart(sessionId) {
  return api.get('/api/cart', sessionId ? { sessionId } : undefined);
}

export function addToCart(data) {
  return api.post('/api/cart', data);
}

export function updateCartItem(itemId, data) {
  if (!itemId) {
    throw new Error('شناسه آیتم سبد خرید برای بروزرسانی ارسال نشده است');
  }

  return api.patch(`/api/cart/items/${itemId}`, data);
}

export function removeCartItem(itemId, data) {
  if (!itemId) {
    throw new Error('شناسه آیتم سبد خرید برای حذف ارسال نشده است');
  }

  return api.delete(`/api/cart/items/${itemId}`, data);
}

export function clearCart(data) {
  return api.delete('/api/cart/clear', data);
}

export function syncCart(data) {
  return api.post('/api/cart/sync', data);
}
