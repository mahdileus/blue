import { FiCalendar, FiGrid } from "react-icons/fi";

import {
  dashboardCardClass,
  formatMembershipDate,
} from "./dashboardUtils";

export default function UserWelcomeCard({ user }) {
  const joinedDate = formatMembershipDate(user?.createdAt);

  return (
    <section className={`${dashboardCardClass} p-4 sm:p-5`}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-fourth text-action">
            <FiGrid
              aria-hidden="true"
              className="h-5 w-5"
              strokeWidth={1.7}
            />
          </span>

          <div className="min-w-0">
            <h1 className="text-lg font-bold leading-8 text-text-dark sm:text-xl">
              داشبورد حساب کاربری
            </h1>

            <p className="mt-1 break-words text-xs leading-7 text-text-muted sm:text-sm">
              {user?.name ? `${user.name}، خوش آمدید. ` : "خوش آمدید. "}
              اطلاعات حساب و وضعیت سفارش‌های خود را مدیریت کنید.
            </p>
          </div>
        </div>

        {joinedDate && (
          <div className="flex shrink-0 items-center gap-2 text-xs leading-6 text-text-muted">
            <FiCalendar
              aria-hidden="true"
              className="h-4 w-4 text-action"
            />

            <span>عضویت از</span>

            <time dateTime={joinedDate.iso}>
              {joinedDate.label}
            </time>
          </div>
        )}
      </div>
    </section>
  );
}