import Link from "next/link";
import { FiShoppingBag } from "react-icons/fi";

import NotificationBell from "../../common/notifications/NotificationBell";

function getInitials(fullName = "") {
  const words = String(fullName)
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!words.length) return "ک";

  const first = Array.from(words[0])[0] || "";

  const last =
    words.length > 1
      ? Array.from(words[words.length - 1])[0] || ""
      : "";

  return `${first}${last}`;
}

export default function Topbar({ fullName = "کاربر" }) {
  const initials = getInitials(fullName);

  return (
    <div className="flex min-h-16 min-w-0 items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="hidden md:block">
          <p className="truncate text-sm text-text-dark">
            <span className="font-semibold">{fullName}</span>
            <span className="text-text-muted">، خوش آمدید</span>
          </p>

          <p className="mt-1 text-[11px] text-text-muted">
            مدیریت سفارش‌ها و اطلاعات حساب
          </p>
        </div>

        <Link
          href="/"
          aria-label="دیجی باربر، صفحه اصلی"
          className="
            inline-flex rounded-sm
            focus-visible:outline-2 focus-visible:outline-offset-4
            focus-visible:outline-action md:hidden
          "
        >
          <img
            src="/bluenial/Group.png"
            width={84}
            height={32}
            alt="دیجی باربر"
            className="h-8 w-[84px] object-contain"
          />
        </Link>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <Link
          href="/products"
          className="
            hidden min-h-10 items-center justify-center gap-2
            rounded-md border border-border px-3 py-2
            text-xs text-text-muted transition-colors
            hover:border-primary hover:text-action
            focus-visible:outline-2 focus-visible:outline-offset-2
            focus-visible:outline-action sm:inline-flex
          "
        >
          <FiShoppingBag
            aria-hidden="true"
            className="h-4 w-4"
            strokeWidth={1.7}
          />
          فروشگاه
        </Link>

        <NotificationBell pageHref="/p-user/notifications" />

        <span
          title={fullName}
          aria-label={`حساب کاربری ${fullName}`}
          className="
            hidden h-9 w-9 shrink-0 items-center justify-center
            rounded-md border border-border bg-light-gray
            text-xs font-semibold text-action sm:flex
          "
        >
          {initials}
        </span>
      </div>
    </div>
  );
}