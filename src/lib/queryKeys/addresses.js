export const addressKeys = {
  all: ['address'],
  lists: () => [...addressKeys.all, 'list'],
  list: () => [...addressKeys.lists()],
  details: () => [...addressKeys.all, 'detail'],
  detail: (id) => [...addressKeys.details(), id],
};
