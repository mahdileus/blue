"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import UsersToolbar from "./UsersToolbar";
import UsersTable from "./UsersTable";
import UserDetailsModal from "./UserDetailsModal";
import SendNotificationModal from "./SendNotificationModal";
import AdminPagination from "@/app/components/module/shared/AdminPagination";

export default function UsersClient() {
  const [query, setQuery] = useState({
    page: 1,
    limit: 10,
    q: "",
    role: "",
    sort: "newest",
    status: "",
  });

  const [data, setData] = useState({ users: [], total: 0, pages: 0 });
  const [loading, setLoading] = useState(false);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationUser, setNotificationUser] = useState(null);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.set(key, value);
      }
    });
    return params.toString();
  }, [query]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/users?${queryString}`);
      const json = await res.json();
      if (res.ok) {
        setData(json);
      } else {
        toast.error(json?.message || "دریافت لیست کاربران ناموفق بود");
      }
    } catch {
      toast.error("خطا در دریافت لیست کاربران");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [queryString]);

  const openDetails = async (id) => {
    try {
      const res = await fetch(`/api/admin/users/${id}`);
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.message || "دریافت جزئیات کاربر ناموفق بود");
        return;
      }
      setSelectedUser(json);
      setDetailsOpen(true);
    } catch {
      toast.error("خطا در دریافت جزئیات کاربر");
    }
  };

  const handleRoleChange = async (id, role) => {
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });

      const json = await res.json().catch(() => ({}));

      if (res.ok) {
        toast.success("نقش کاربر بروزرسانی شد");
        fetchUsers();
      } else {
        toast.error(json?.message || "تغییر نقش ناموفق بود");
      }
    } catch {
      toast.error("خطا در تغییر نقش کاربر");
    }
  };

  const handleBanToggle = async (id, isBanned) => {
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isBanned: !isBanned }),
      });

      const json = await res.json().catch(() => ({}));

      if (res.ok) {
        toast.success(isBanned ? "کاربر از بن خارج شد" : "کاربر بن شد");
        fetchUsers();
      } else {
        toast.error(json?.message || "بروزرسانی وضعیت کاربر ناموفق بود");
      }
    } catch {
      toast.error("خطا در تغییر وضعیت کاربر");
    }
  };

  const handleSendNotification = (user) => {
    setNotificationUser(user);
    setNotificationOpen(true);
  };

  return (
    <div className="space-y-8">
      <UsersToolbar
        query={query}
        onSearch={(q) => setQuery((p) => ({ ...p, q, page: 1 }))}
        onFilter={(key, val) =>
          setQuery((p) => ({ ...p, [key]: val, page: 1 }))
        }
      />

      <UsersTable
        users={data.users}
        loading={loading}
        onDetails={openDetails}
        onRoleChange={handleRoleChange}
        onBanToggle={handleBanToggle}
        onSendNotification={handleSendNotification}
      />

      <AdminPagination
        page={query.page}
        pages={data.pages}
        total={data.total}
        limit={query.limit}
        disabled={loading}
        totalLabel="کاربر"
        onPage={(page) => setQuery((p) => ({ ...p, page }))}
        onLimit={(limit) =>
          setQuery((p) => ({
            ...p,
            limit: Number(limit),
            page: 1, // وقتی تعداد در صفحه عوض شد، برو صفحه اول
          }))
        }
      />

      {detailsOpen && (
        <UserDetailsModal
          user={selectedUser}
          onClose={() => setDetailsOpen(false)}
        />
      )}

      {notificationOpen && (
        <SendNotificationModal
          user={notificationUser}
          onClose={() => {
            setNotificationOpen(false);
            setNotificationUser(null);
          }}
        />
      )}
    </div>
  );
}