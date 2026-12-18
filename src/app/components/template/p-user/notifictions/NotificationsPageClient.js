"use client";

import { useEffect, useState } from "react";
import {
  getNotifications,
  markAllNotificationsRead,
} from "@/lib/api/notifications";
import NotificationItem from "@/app/components/common/notifications/NotificationItem";

const FILTERS = [
  { label: "همه", value: "all" },
  { label: "خوانده‌نشده", value: "unread" },
  { label: "خوانده‌شده", value: "read" },
];

export default function NotificationsPageClient({
  title = "اعلان‌ها",
}) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [markAllLoading, setMarkAllLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchData = async ({
    nextPage = page,
    nextStatus = status,
  } = {}) => {
    try {
      setLoading(true);
      setError("");

      const res = await getNotifications({
        page: nextPage,
        limit: 10,
        status: nextStatus,
      });

      setNotifications(res?.data?.notifications || []);
      setUnreadCount(res?.data?.unreadCount || 0);
      setPagination(
        res?.data?.pagination || {
          page: 1,
          limit: 10,
          total: 0,
          totalPages: 1,
        }
      );
    } catch (error) {
      console.error("getNotifications failed:", error);
      setNotifications([]);
      setUnreadCount(0);
      setError("دریافت اعلان‌ها با مشکل مواجه شد");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData({ nextPage: page, nextStatus: status });
  }, [page, status]);

  const handleFilterChange = (value) => {
    setStatus(value);
    setPage(1);
  };

  const handleMarkAllRead = async () => {
    try {
      setMarkAllLoading(true);
      await markAllNotificationsRead();
      await fetchData({ nextPage: page, nextStatus: status });
    } catch (error) {
      console.error("markAllNotificationsRead failed:", error);
    } finally {
      setMarkAllLoading(false);
    }
  };

  const handleReadOne = (id) => {
    setNotifications((prev) =>
      prev.map((item) =>
        item._id === id ? { ...item, isRead: true } : item
      )
    );

    setUnreadCount((prev) => Math.max(prev - 1, 0));
  };

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-5 py-5 border-b border-gray-100">
          <div>
            <h1 className="text-lg md:text-xl font-bold text-gray-800">
              {title}
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              تعداد اعلان‌های خوانده‌نشده: {unreadCount}
            </p>
          </div>

          <button
            onClick={handleMarkAllRead}
            disabled={markAllLoading || unreadCount === 0}
            className="
              h-11 px-4 rounded-xl text-sm font-medium
              bg-[#ff9b3d] text-white hover:bg-[#ff7f12]
              disabled:opacity-50 disabled:cursor-not-allowed transition
            "
          >
            {markAllLoading ? "در حال انجام..." : "خواندن همه"}
          </button>
        </div>

        <div className="flex flex-wrap gap-2 px-5 py-4 border-b border-gray-100">
          {FILTERS.map((filter) => (
            <button
              key={filter.value}
              onClick={() => handleFilterChange(filter.value)}
              className={`
                px-4 py-2 rounded-xl text-sm transition border
                ${
                  status === filter.value
                    ? "bg-[#ff9b3d] text-white border-[#ff9b3d]"
                    : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                }
              `}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <div>
          {loading ? (
            <div className="p-5 text-sm text-gray-500">در حال بارگذاری...</div>
          ) : error ? (
            <div className="p-5 text-sm text-red-500">{error}</div>
          ) : notifications.length === 0 ? (
            <div className="p-5 text-sm text-gray-500">
              اعلانی برای نمایش وجود ندارد.
            </div>
          ) : (
            notifications.map((notification) => (
              <NotificationItem
                key={notification._id}
                notification={notification}
                onRead={handleReadOne}
              />
            ))
          )}
        </div>

        <div className="flex items-center justify-between px-5 py-4 border-t border-gray-100">
          <button
            onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
            disabled={pagination.page <= 1}
            className="
              px-4 py-2 rounded-xl border border-gray-200 text-sm
              hover:bg-gray-50 transition
              disabled:opacity-50 disabled:cursor-not-allowed
            "
          >
            قبلی
          </button>

          <p className="text-sm text-gray-500">
            صفحه {pagination.page} از {pagination.totalPages || 1}
          </p>

          <button
            onClick={() =>
              setPage((prev) =>
                Math.min(prev + 1, pagination.totalPages || 1)
              )
            }
            disabled={pagination.page >= (pagination.totalPages || 1)}
            className="
              px-4 py-2 rounded-xl border border-gray-200 text-sm
              hover:bg-gray-50 transition
              disabled:opacity-50 disabled:cursor-not-allowed
            "
          >
            بعدی
          </button>
        </div>
      </div>
    </div>
  );
}
