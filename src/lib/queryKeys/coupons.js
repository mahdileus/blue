export const couponKeys = {
  all: ['coupons'],
  validate: (payload = {}) => [...couponKeys.all, 'validate', payload],
};
