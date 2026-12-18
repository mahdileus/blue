import { FiCheckCircle, FiCircle } from "react-icons/fi";

import {
  dashboardCardClass,
  profileFields,
  hasValue,
  formatNumber,
} from "./dashboardUtils";

export default function UserAccountProgress({ user }) {
  const filledCount = profileFields.filter((field) =>
    hasValue(user?.[field.key])
  ).length;

  const percent = Math.round(
    (filledCount / profileFields.length) * 100
  );

  return (
    <section className={`${dashboardCardClass} p-4 sm:p-5`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-text-dark">
          تکمیل اطلاعات
        </h2>

        <span className="text-base font-bold text-action">
          {formatNumber(percent)}٪
        </span>
      </div>

      <div
        role="progressbar"
        aria-label="درصد تکمیل اطلاعات حساب"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${formatNumber(percent)} درصد`}
        className="mt-4 h-1.5 overflow-hidden rounded-full bg-light-gray"
      >
        <div
          className="h-full rounded-full bg-action transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${percent}%` }}
        />
      </div>

      <ul className="mt-4 divide-y divide-border">
        {profileFields.map((field) => {
          const filled = hasValue(user?.[field.key]);
          const Icon = filled ? FiCheckCircle : FiCircle;

          return (
            <li
              key={field.key}
              className="flex items-center justify-between gap-3 py-3"
            >
              <span className="text-xs text-text-muted">
                {field.label}
              </span>

              <span className="inline-flex items-center gap-1.5">
                <span className="sr-only">
                  {filled ? "ثبت شده" : "ثبت نشده"}
                </span>

                <Icon
                  aria-hidden="true"
                  className={`h-4 w-4 ${
                    filled ? "text-action" : "text-text-muted/50"
                  }`}
                />
              </span>
            </li>
          );
        })}
      </ul>

      <p className="mt-2 text-[11px] leading-6 text-text-muted">
        این بخش وضعیت ثبت اطلاعات را نشان می‌دهد.
      </p>
    </section>
  );
}