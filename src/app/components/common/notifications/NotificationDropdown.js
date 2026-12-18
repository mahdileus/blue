"use client";

import { useEffect, useState } from "react";
import { getNotifications } from "@/lib/api/notifications";
import NotificationItem from "./NotificationItem";
import Link from "next/link";

export default function NotificationDropdown({
  onChanged,
  onClose,
  pageHref = "/p-user/notifications",
}) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchNotifications = async () => {
    try {
      console.log("[NotificationDropdown] fetchNotifications started");
      setLoading(true);
      setError("");

      const res = await getNotifications();
      console.log("[NotificationDropdown] getNotifications response:", res);

      const items = res?.data?.notifications || [];
      console.log("[NotificationDropdown] notifications length:", items.length);
      console.log("[NotificationDropdown] notifications:", items);

      setNotifications(items);
    } catch (err) {
      console.error("[NotificationDropdown] getNotifications failed:", err);
      setError("دریافت اعلان‌ها با مشکل مواجه شد");
    } finally {
      setLoading(false);
      console.log("[NotificationDropdown] fetchNotifications finished");
    }
  };

  useEffect(() => {
    console.log("[NotificationDropdown] mounted");
    fetchNotifications();
  }, []);

  const handleRead = (id) => {
    console.log("[NotificationDropdown] handleRead:", id);

    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );

    onChanged?.();
  };

  return (
    <div
      className="
        absolute left-0 mt-3 w-80
        bg-white border border-gray-200 rounded-2xl
        shadow-lg overflow-hidden z-50
      "
    >
      <div className="px-4 py-3 border-b border-gray-100 text-sm font-semibold">
        اعلان‌ها
      </div>

      <div className="max-h-80 overflow-y-auto">
        {loading && (
          <p className="p-4 text-sm text-gray-500">در حال دریافت اعلان‌ها...</p>
        )}

        {!loading && error && (
          <p className="p-4 text-sm text-red-500">{error}</p>
        )}

        {!loading && !error && notifications.length === 0 && (
          <p className="p-4 text-sm text-gray-500">اعلانی وجود ندارد</p>
        )}

        {!loading &&
          !error &&
          notifications.map((notification) => (
            <NotificationItem
              key={notification._id}
              notification={notification}
              onRead={handleRead}
              onClose={onClose}
            />
          ))}
      </div>

      <div className="border-t border-gray-100">
        <Link
          href={pageHref}
          onClick={() => {
            console.log("[NotificationDropdown] go to page:", pageHref);
            onClose?.();
          }}
          className="block text-center text-sm py-3 text-orange-500 hover:bg-gray-50"
        >
          مشاهده همه اعلان‌ها
        </Link>
      </div>
    </div>
  );
}
