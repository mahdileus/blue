import Link from "next/link";

import {
  FiShoppingBag,
  FiMessageSquare,
  FiHeart,
  FiMapPin,
  FiUser,
  FiSettings,
  FiChevronLeft,
} from "react-icons/fi";

import { dashboardCardClass } from "./dashboardUtils";

const actions = [
  {
    title: "سفارش‌ها",
    href: "/p-user/orders",
    icon: FiShoppingBag,
  },
  {
    title: "پشتیبانی",
    href: "/p-user/tickets",
    icon: FiMessageSquare,
  },
  {
    title: "علاقه‌مندی‌ها",
    href: "/p-user/wishlist",
    icon: FiHeart,
  },
  {
    title: "آدرس‌ها",
    href: "/p-user/addresses",
    icon: FiMapPin,
  },
  {
    title: "اطلاعات حساب",
    href: "#user-profile",
    icon: FiUser,
  },
  {
    title: "تنظیمات",
    href: "/p-user/settings",
    icon: FiSettings,
  },
];

export default function UserQuickActions() {
  return (
    <section className={`${dashboardCardClass} p-4 sm:p-5`}>
      <h2 className="text-sm font-bold text-text-dark">
        دسترسی سریع
      </h2>

      <nav aria-label="دسترسی سریع حساب کاربری" className="mt-3">
        <ul className="space-y-1">
          {actions.map((action) => {
            const Icon = action.icon;

            return (
              <li key={action.href}>
                <Link
                  href={action.href}
                  className="
                    flex min-h-10 items-center gap-2.5
                    rounded-md px-2 py-2 text-xs text-text-muted
                    transition-colors hover:bg-light-gray hover:text-action
                    focus-visible:outline-2 focus-visible:outline-offset-2
                    focus-visible:outline-action
                  "
                >
                  <Icon
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-action"
                    strokeWidth={1.7}
                  />

                  <span className="flex-1">{action.title}</span>

                  <FiChevronLeft
                    aria-hidden="true"
                    className="h-3.5 w-3.5"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </section>
  );
}