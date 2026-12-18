export const shippingKeys = {
  all: ['shipping-methods'],
  lists: () => [...shippingKeys.all, 'list'],
  list: (addressId) => [...shippingKeys.lists(), addressId ?? null],
};
