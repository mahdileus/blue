"use client";

import { useEffect, useState } from "react";
import { getUnreadCount } from "@/lib/api/notifications";

export default function useNotifications() {
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchUnread = async () => {
    try {
      console.log("[useNotifications] fetching unread count...");
      const res = await getUnreadCount();
      console.log("[useNotifications] response:", res);

      setUnreadCount(res?.data?.unreadCount || 0);
    } catch (error) {
      console.error("[useNotifications] getUnreadCount failed:", error);
      setUnreadCount(0);
    }
  };

  useEffect(() => {
    console.log("[useNotifications] mounted");
    fetchUnread();

    const interval = setInterval(fetchUnread, 45000);
    return () => clearInterval(interval);
  }, []);

  return {
    unreadCount,
    refresh: fetchUnread,
  };
}
