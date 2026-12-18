export const paymentKeys = {
  all: ['payment'],
  status: (orderId) => [...paymentKeys.all, 'status', orderId],
};
