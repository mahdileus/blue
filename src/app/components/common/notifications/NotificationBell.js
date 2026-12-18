"use client";

import { useEffect, useState } from "react";
import { BiSolidBell } from "react-icons/bi";
import useNotifications from "@/hooks/useNotifications";
import NotificationDropdown from "./NotificationDropdown";

export default function NotificationBell({
  pageHref = "/p-user/notifications",
}) {
  const { unreadCount, refresh } = useNotifications();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    console.log("[NotificationBell] mounted");
  }, []);

  useEffect(() => {
    console.log("[NotificationBell] unreadCount changed:", unreadCount);
  }, [unreadCount]);

  useEffect(() => {
    console.log("[NotificationBell] pageHref:", pageHref);
  }, [pageHref]);

  return (
    <div className="relative">
      <button
        onClick={() => {
          console.log("[NotificationBell] bell clicked, open before:", open);
          setOpen((prev) => !prev);
        }}
        className="
          relative h-11 w-11 flex items-center justify-center
          rounded-xl bg-white border border-gray-200 shadow-sm
          hover:bg-gray-50 transition text-gray-700
        "
      >
        <BiSolidBell className="h-5 w-5" />

        {unreadCount > 0 && (
          <span
            className="
              absolute -right-1 -top-1 h-4 min-w-[16px] px-1
              rounded-full bg-[#ff9436] text-white text-[10px]
              flex items-center justify-center
            "
          >
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <NotificationDropdown
          onChanged={() => {
            console.log("[NotificationBell] onChanged -> refresh()");
            refresh?.();
          }}
          pageHref={pageHref}
          onClose={() => {
            console.log("[NotificationBell] dropdown closed");
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}
