import Link from "next/link";

import {
  FiShoppingBag,
  FiMessageSquare,
  FiHeart,
  FiCreditCard,
  FiChevronLeft,
} from "react-icons/fi";

import {
  dashboardCardClass,
  formatNumber,
} from "./dashboardUtils";

export default function UserMiniStats({ stats = {} }) {
  const items = [
    {
      title: "سفارش‌ها",
      value: stats.ordersCount,
      description: "سفارش ثبت‌شده",
      icon: FiShoppingBag,
      href: "/p-user/orders",
    },
    {
      title: "تیکت‌ها",
      value: stats.ticketsCount,
      description: "درخواست پشتیبانی",
      icon: FiMessageSquare,
      href: "/p-user/tickets",
    },
    {
      title: "علاقه‌مندی‌ها",
      value: stats.wishlistCount,
      description: "محصول ذخیره‌شده",
      icon: FiHeart,
      href: "/p-user/wishlist",
    },
    {
      title: "کیف پول",
      value: stats.walletBalance,
      description: "اعتبار حساب",
      icon: FiCreditCard,
      currency: true,
    },
  ];

  return (
    <section aria-label="آمار حساب کاربری">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon;

          const content = (
            <>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-text-muted">
                  {item.title}
                </span>

                <Icon
                  aria-hidden="true"
                  className="h-[18px] w-[18px] shrink-0 text-action"
                  strokeWidth={1.7}
                />
              </div>

              <div className="mt-4 flex flex-wrap items-baseline gap-1.5">
                <span className="break-words text-2xl font-bold text-text-dark">
                  {formatNumber(item.value)}
                </span>

                {item.currency && (
                  <span className="text-[11px] text-text-muted">
                    تومان
                  </span>
                )}
              </div>

              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-[11px] leading-6 text-text-muted">
                  {item.description}
                </span>

                {item.href && (
                  <FiChevronLeft
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-text-muted"
                  />
                )}
              </div>
            </>
          );

          return item.href ? (
            <Link
              key={item.title}
              href={item.href}
              aria-label={`مشاهده ${item.title}`}
              className={`
                ${dashboardCardClass} block p-4
                transition-colors hover:border-primary
                focus-visible:outline-2 focus-visible:outline-offset-2
                focus-visible:outline-action
              `}
            >
              {content}
            </Link>
          ) : (
            <div key={item.title} className={`${dashboardCardClass} p-4`}>
              {content}
            </div>
          );
        })}
      </div>
    </section>
  );
}