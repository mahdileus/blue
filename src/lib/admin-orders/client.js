async function request(url, options = {}) {
  const res = await fetch(url, {
    credentials: "same-origin",
    cache: "no-store",
    ...options,
  });
  let body;
  try {
    body = await res.json();
  } catch {
    throw new Error("پاسخ سرور قابل خواندن نیست؛ دوباره تلاش کنید.");
  }
  if (!res.ok) throw new Error(body?.message || "درخواست ناموفق بود");
  return body;
}
export function fetchAdminOrders(params, signal) {
  return request(`/api/admin/orders?${params.toString()}`, { signal });
}
export function changeOrderArchive(ids, action) {
  return request("/api/admin/orders/archive", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids, action }),
  });
}
