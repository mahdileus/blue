const defaultOptions = {
  cache: "no-store",
  credentials: "include",
};

export async function getNotifications(params = {}) {
  const searchParams = new URLSearchParams();

  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.status) searchParams.set("status", params.status);

  const queryString = searchParams.toString();
  const url = queryString
    ? `/api/notifications?${queryString}`
    : "/api/notifications";

  console.log("[api] getNotifications ->", url);

  const res = await fetch(url, {
    method: "GET",
    ...defaultOptions,
  });

  console.log("[api] getNotifications status:", res.status);

  if (!res.ok) {
    const text = await res.text();
    console.error("[api] getNotifications failed body:", text);
    throw new Error(`Failed to fetch notifications: ${res.status}`);
  }

  const data = await res.json();
  console.log("[api] getNotifications data:", data);
  return data;
}

export async function getUnreadCount() {
  const url = "/api/notifications/unread-count";
  console.log("[api] getUnreadCount ->", url);

  const res = await fetch(url, {
    method: "GET",
    ...defaultOptions,
  });

  console.log("[api] getUnreadCount status:", res.status);

  if (!res.ok) {
    const text = await res.text();
    console.error("[api] getUnreadCount failed body:", text);
    throw new Error(`Failed to fetch unread count: ${res.status}`);
  }

  const data = await res.json();
  console.log("[api] getUnreadCount data:", data);
  return data;
}

export async function markNotificationRead(id) {
  const url = `/api/notifications/${id}/read`;
  console.log("[api] markNotificationRead ->", url);

  const res = await fetch(url, {
    method: "PATCH",
    credentials: "include",
  });

  console.log("[api] markNotificationRead status:", res.status);

  if (!res.ok) {
    const text = await res.text();
    console.error("[api] markNotificationRead failed body:", text);
    throw new Error(`Failed to mark notification as read: ${res.status}`);
  }

  const data = await res.json();
  console.log("[api] markNotificationRead data:", data);
  return data;
}

export async function markAllNotificationsRead() {
  const url = "/api/notifications/read-all";
  console.log("[api] markAllNotificationsRead ->", url);

  const res = await fetch(url, {
    method: "PATCH",
    credentials: "include",
  });

  console.log("[api] markAllNotificationsRead status:", res.status);

  if (!res.ok) {
    const text = await res.text();
    console.error("[api] markAllNotificationsRead failed body:", text);
    throw new Error(`Failed to mark all notifications as read: ${res.status}`);
  }

  const data = await res.json();
  console.log("[api] markAllNotificationsRead data:", data);
  return data;
}
