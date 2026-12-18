export const cartKeys = {
  all: ['cart'],
  detail: (sessionId) => [...cartKeys.all, sessionId || 'auth'],
};
