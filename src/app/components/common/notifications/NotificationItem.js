"use client";

import Link from "next/link";
import { markNotificationRead } from "@/lib/api/notifications";

export default function NotificationItem({ notification, onRead, onClose }) {
  const handleClick = async () => {
    console.log("[NotificationItem] clicked notification:", notification);

    try {
      if (!notification.isRead) {
        console.log("[NotificationItem] marking as read:", notification._id);
        const res = await markNotificationRead(notification._id);
        console.log("[NotificationItem] markNotificationRead response:", res);
        onRead?.(notification._id);
      }
    } catch (error) {
      console.error("[NotificationItem] markNotificationRead failed:", error);
    } finally {
      onClose?.();
    }
  };

  return (
    <Link
      href={notification.link || "#"}
      onClick={handleClick}
      className={`
        block px-4 py-3 border-b border-gray-100
        hover:bg-gray-50 transition
        ${!notification.isRead ? "bg-orange-50" : ""}
      `}
    >
      <p className="text-sm text-gray-800 line-clamp-1">
        {notification.title}
      </p>

      <p className="text-xs text-gray-500 mt-1 line-clamp-2">
        {notification.message}
      </p>
    </Link>
  );
}
