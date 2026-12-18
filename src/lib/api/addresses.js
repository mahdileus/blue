import { api } from '@/lib/api';

export async function getAddresses() {
  const res = await api.get('/api/address');
  return res.data;
}

export async function createAddress(data) {
  const res = await api.post('/api/address', data);
  return res.data;
}

export async function updateAddress(id, data) {
  const res = await api.patch(`/api/address/${id}`, data);
  return res.data;
}

export async function deleteAddress(id) {
  const res = await api.delete(`/api/address/${id}`);
  return res.data;
}

export async function setDefaultAddress(id) {
  const res = await api.patch(`/api/address/${id}/default`);
  return res.data;
}
export async function getAddressById(id) {
  const res = await api.get(`/api/address/${id}`);
  return res.data;
}

