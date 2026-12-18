"use client";

import { useState } from "react";

import {
  FiUser,
  FiPhone,
  FiCreditCard,
  FiMail,
  FiEdit2,
} from "react-icons/fi";

import EditUserInfoModal from "./EditUserInfoModal";

import {
  dashboardCardClass,
  dashboardButtonClass,
  hasValue,
} from "./dashboardUtils";

const fields = [
  {
    key: "name",
    label: "نام و نام خانوادگی",
    icon: FiUser,
    direction: "rtl",
  },
  {
    key: "phone",
    label: "شماره موبایل",
    icon: FiPhone,
    direction: "ltr",
  },
  {
    key: "idCard",
    label: "کد ملی",
    icon: FiCreditCard,
    direction: "ltr",
  },
  {
    key: "email",
    label: "ایمیل",
    icon: FiMail,
    direction: "ltr",
  },
];

export default function UserInfoBox({
  user = {},
  onUserUpdated,
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <section
        id="user-profile"
        aria-labelledby="user-profile-title"
        className={`${dashboardCardClass} scroll-mt-24`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4 sm:p-5">
          <div>
            <h2
              id="user-profile-title"
              className="text-base font-bold text-text-dark"
            >
              اطلاعات حساب
            </h2>

            <p className="mt-1 text-xs leading-6 text-text-muted">
              اطلاعات شخصی و راه‌های ارتباطی شما
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen(true)}
            aria-haspopup="dialog"
            className={dashboardButtonClass}
          >
            <FiEdit2 aria-hidden="true" className="h-3.5 w-3.5" />
            ویرایش اطلاعات
          </button>
        </div>

        <dl className="grid min-w-0 gap-x-6 px-4 sm:grid-cols-2 sm:px-5">
          {fields.map((field) => {
            const Icon = field.icon;
            const filled = hasValue(user[field.key]);

            return (
              <div
                key={field.key}
                className="min-w-0 border-b border-border py-5"
              >
                <dt className="flex items-center gap-2 text-xs text-text-muted">
                  <Icon
                    aria-hidden="true"
                    className="h-4 w-4 text-action"
                    strokeWidth={1.7}
                  />

                  {field.label}
                </dt>

                <dd className="mt-3 min-h-6 break-words text-sm font-medium leading-7 text-text-dark">
                  {filled ? (
                    <bdi dir={field.direction}>
                      {String(user[field.key])}
                    </bdi>
                  ) : (
                    <span className="font-normal text-text-muted">
                      ثبت نشده
                    </span>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>

        <p className="px-4 py-4 text-xs leading-7 text-text-muted sm:px-5">
          برای تغییر نام، ایمیل یا کد ملی، گزینه ویرایش اطلاعات را انتخاب کنید.
        </p>
      </section>

      {isOpen && (
        <EditUserInfoModal
          open
          user={user}
          onClose={() => setIsOpen(false)}
          onUpdated={onUserUpdated}
        />
      )}
    </>
  );
}