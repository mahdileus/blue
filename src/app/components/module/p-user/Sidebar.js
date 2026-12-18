"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  FiGrid,
  FiShoppingBag,
  FiHeart,
  FiMapPin,
  FiHeadphones,
  FiCreditCard,
  FiLogOut,
  FiArrowLeft,
  FiUser,
  FiX,
} from "react-icons/fi";

import SidebarItem from "./SidebarItem";

const menuItems = [
  {
    icon: FiGrid,
    label: "داشبورد",
    href: "/p-user/dashboard",
    exact: true,
    activePaths: ["/p-user"],
  },
  {
    icon: FiShoppingBag,
    label: "سفارش‌ها",
    href: "/p-user/orders",
    exact: false,
  },
  {
    icon: FiHeart,
    label: "علاقه‌مندی‌ها",
    href: "/p-user/wishlist",
    exact: false,
  },
  {
    icon: FiMapPin,
    label: "آدرس‌ها",
    href: "/p-user/addresses",
    exact: false,
  },
  {
    icon: FiHeadphones,
    label: "پشتیبانی",
    href: "/p-user/tickets",
    exact: false,
  },
  {
    icon: FiCreditCard,
    label: "کیف پول",
    disabled: true,
    badge: "به‌زودی",
  },
];

export default function Sidebar({
  fullName = "کاربر",
  onNavigate,
  onClose,
}) {
  const router = useRouter();

  const logoutLock = useRef(false);

  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    if (logoutLock.current) return;

    logoutLock.current = true;

    setLoggingOut(true);
    setLogoutError("");

    try {
      const response = await fetch("/api/auth/signout", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("خروج از حساب انجام نشد. دوباره تلاش کنید.");
      }

      onNavigate?.();

      router.replace("/");
      router.refresh();
    } catch (error) {
      setLogoutError(
        error?.message ||
        "ارتباط با سرور برقرار نشد. دوباره تلاش کنید."
      );

      logoutLock.current = false;
      setLoggingOut(false);
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      {/* نشان فروشگاه */}
      <div className="flex min-h-16 shrink-0 items-center justify-between gap-3 border-b border-border px-5">
        <Link
          href="/"
          onClick={onNavigate}
          aria-label="دیجی باربر، صفحه اصلی"
          className="
            rounded-sm focus-visible:outline-2
            focus-visible:outline-offset-4
            focus-visible:outline-action
          "
        >
          <img
            src="/bluenial/Group.png"
            width={104}
            height={40}
            alt="دیجی باربر"
            className="h-10 w-[104px] object-contain"
          />
        </Link>

        {onClose && (
          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="بستن منو"
            className="
              grid h-9 w-9 place-items-center rounded-md
              text-text-muted transition-colors
              hover:bg-light-gray hover:text-action
              focus-visible:outline-2
              focus-visible:outline-action
            "
          >
            <FiX
              aria-hidden="true"
              className="h-5 w-5"
            />
          </button>
        )}
      </div>

      {/* اطلاعات حساب */}
      <div className="shrink-0 px-5 py-5">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-fourth text-action">
            <FiUser
              aria-hidden="true"
              className="h-5 w-5"
              strokeWidth={1.6}
            />
          </span>

          <div className="min-w-0">
            <p
              title={fullName}
              className="truncate text-sm font-semibold text-text-dark"
            >
              {fullName}
            </p>

            <p className="mt-1 text-[11px] text-text-muted">
              حساب کاربری دیجی باربر
            </p>
          </div>
        </div>
      </div>

      {/* لینک‌ها */}
      <nav
        aria-label="بخش‌های حساب کاربری"
        className="min-h-0 flex-1 overflow-y-auto px-3 pb-5"
      >
        <ul className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <li key={item.href || item.label}>
                <SidebarItem
                  icon={
                    <Icon
                      aria-hidden="true"
                      className="h-[18px] w-[18px]"
                      strokeWidth={1.7}
                    />
                  }
                  label={item.label}
                  href={item.href}
                  exact={item.exact}
                  activePaths={item.activePaths}
                  disabled={item.disabled}
                  badge={item.badge}
                  onNavigate={onNavigate}
                />
              </li>
            );
          })}
        </ul>
      </nav>

      {/* خروج و بازگشت */}
      <div className="shrink-0 space-y-2 border-t border-border p-3">
        <SidebarItem
          icon={
            <FiArrowLeft
              aria-hidden="true"
              className="h-[18px] w-[18px]"
            />
          }
          label="بازگشت به فروشگاه"
          href="/products"
          onNavigate={onNavigate}
        />

        {confirmLogout ? (
          <div
            role="group"
            aria-label="تأیید خروج از حساب"
            className="rounded-md border border-border bg-light-gray p-3"
          >
            <p className="text-xs leading-6 text-text-dark">
              از حساب کاربری خارج می‌شوید؟
            </p>

            {logoutError && (
              <p
                role="alert"
                className="mt-2 text-xs leading-6 text-rose-700"
              >
                {logoutError}
              </p>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="
                  min-h-10 rounded-full bg-action px-2 py-2
                  text-xs font-semibold text-white
                  transition-opacity hover:opacity-90
                  focus-visible:outline-2
                  focus-visible:outline-offset-2
                  focus-visible:outline-action
                  disabled:cursor-wait disabled:opacity-60
                "
              >
                {loggingOut ? "در حال خروج…" : "خروج"}
              </button>

              <button
                type="button"
                disabled={loggingOut}
                onClick={() => {
                  setConfirmLogout(false);
                  setLogoutError("");
                }}
                className="
                  min-h-10 rounded-md border border-border
                  bg-white px-2 py-2 text-xs text-text-muted
                  hover:text-text-dark
                  focus-visible:outline-2
                  focus-visible:outline-offset-2
                  focus-visible:outline-action
                  disabled:opacity-50
                "
              >
                انصراف
              </button>
            </div>
          </div>
        ) : (
          <SidebarItem
            icon={
              <FiLogOut
                aria-hidden="true"
                className="h-[18px] w-[18px]"
              />
            }
            label="خروج از حساب"
            variant="danger"
            onClick={() => {
              setLogoutError("");
              setConfirmLogout(true);
            }}
          />
        )}
      </div>
    </div>
  );
}