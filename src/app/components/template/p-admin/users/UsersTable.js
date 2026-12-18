"use client";

import {
  Bell,
  ShieldCheck,
  Clock3,
  UserRound,
  Eye,
  Ban,
  ShieldOff,
  ChevronDown,
  Loader2,
  UsersRound,
} from "lucide-react";

const actionClass =
  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg " +
  "border transition-colors focus-visible:outline-none " +
  "focus-visible:ring-2 focus-visible:ring-[#003cff] " +
  "focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40";

function PartnerBadge({ status }) {
  const config = {
    APPROVED: {
      label: "همکار",
      Icon: ShieldCheck,
      style: "border-[#becbe1] bg-[#dde4f0] text-[#003CFF]",
    },
    PENDING: {
      label: "درخواست همکاری",
      Icon: Clock3,
      style: "border-[#e4c998] bg-[#f5e5c9] text-[#8a5313]",
    },
  }[status];

  if (!config) return null;

  const { label, Icon, style } = config;

  return (
    <span
      className={`inline-flex w-fit items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${style}`}
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      {label}
    </span>
  );
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("fa-IR");
}

export default function UsersTable({
  users,
  loading,
  onRoleChange,
  onBanToggle,
  onDetails,
  onSendNotification,
}) {
  return (
    <div
      dir="rtl"
      aria-busy={loading}
      className="min-w-0 overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white text-[#141414]"
    >
      <div className="overflow-x-auto">
        <table
          aria-label="فهرست کاربران"
          className="w-full min-w-[1050px] border-collapse text-right text-xs"
        >
          <thead>
            <tr className="border-b border-[#e5eaf2] bg-[#f8f9fb] text-[#5b6e94]">
              {[
                "کاربر",
                "شماره تماس",
                "ایمیل",
                "نقش",
                "وضعیت",
                "تاریخ ثبت‌نام",
              ].map((title) => (
                <th
                  key={title}
                  scope="col"
                  className="whitespace-nowrap px-4 py-3.5 font-medium"
                >
                  {title}
                </th>
              ))}

              <th
                scope="col"
                className="px-4 py-3.5 text-center font-medium"
              >
                عملیات
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#eceff5]">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-16">
                  <div
                    role="status"
                    className="flex items-center justify-center gap-2 text-[#5b6e94]"
                  >
                    <Loader2
                      className="h-4 w-4 animate-spin text-[#003CFF] motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                    در حال دریافت کاربران…
                  </div>
                </td>
              </tr>
            ) : !users?.length ? (
              <tr>
                <td colSpan={7} className="px-4 py-16 text-center">
                  <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#eceff5] text-[#5b6e94]">
                    <UsersRound className="h-5 w-5" aria-hidden="true" />
                  </div>

                  <p className="font-semibold text-[#4263ce]">
                    کاربری پیدا نشد
                  </p>
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr
                  key={user._id}
                  className="transition-colors hover:bg-[#f8f9fb]"
                >
                  <td className="px-4 py-4">
                    <div className="flex items-start gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#eceff5] text-[#003CFF]">
                        <UserRound
                          className="h-4 w-4"
                          aria-hidden="true"
                        />
                      </div>

                      <div className="min-w-0">
                        <p
                          title={user.name || ""}
                          className="max-w-[180px] truncate font-semibold leading-5 text-[#141414]"
                        >
                          {user.name || "—"}
                        </p>

                        <p
                          title={String(user._id || "")}
                          className="mt-0.5 max-w-[145px] truncate text-[10px] text-[#6a6663]"
                        >
                          شناسه: <bdi>{user._id || "—"}</bdi>
                        </p>

                        {["APPROVED", "PENDING"].includes(
                          user.partnerStatus
                        ) && (
                          <div className="mt-1.5">
                            <PartnerBadge status={user.partnerStatus} />
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-4 py-4 text-[#526582]">
                    <bdi dir="ltr">{user.phone || "—"}</bdi>
                  </td>

                  <td className="px-4 py-4 text-[#526582]">
                    <span
                      dir="ltr"
                      title={user.email || ""}
                      className="block max-w-[190px] truncate text-right"
                    >
                      {user.email || "—"}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    <div className="relative w-[116px]">
                      <select
                        value={user.role}
                        onChange={(event) =>
                          onRoleChange(user._id, event.target.value)
                        }
                        aria-label={`نقش ${user.name || "کاربر"}`}
                        className="h-8 w-full appearance-none rounded-lg border border-[#d5deed] bg-[#f8f9fb] pl-7 pr-2.5 text-xs font-medium text-[#003CFF] outline-none transition-colors hover:border-[#b8c7e0] focus-visible:ring-2 focus-visible:ring-[#003cff] focus-visible:ring-offset-2"
                      >
                        <option value="USER">کاربر</option>
                        <option value="ADMIN">مدیر</option>
                        <option value="MODERATOR">ناظر</option>
                      </select>

                      <ChevronDown
                        className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5b6e94]"
                        aria-hidden="true"
                      />
                    </div>
                  </td>

                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                        user.isBanned
                          ? "border-[#e7b7bd] bg-[#f3dada] text-[#a52332]"
                          : "border-[#b3d7c2] bg-[#d5ecdf] text-[#166044]"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-[5px] w-[5px] rounded-full bg-current"
                      />
                      {user.isBanned ? "مسدود" : "فعال"}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-4 py-4 tabular-nums text-[#647793]">
                    {formatDate(user.createdAt)}
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onDetails(user._id)}
                        title="مشاهده جزئیات"
                        aria-label={`مشاهده جزئیات ${user.name || "کاربر"}`}
                        className={`${actionClass} border-[#d8e0ee] bg-white text-[#4263ce] hover:border-[#b8c7e0] hover:bg-[#e8eef7]`}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        disabled={!onSendNotification}
                        onClick={() => onSendNotification?.(user)}
                        title="ارسال اعلان"
                        aria-label={`ارسال اعلان به ${user.name || "کاربر"}`}
                        className={`${actionClass} border-[#e8cfb8] bg-[#fbf1e7] text-[#9a5a27] enabled:hover:bg-[#f5e3d1]`}
                      >
                        <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onBanToggle(user._id, user.isBanned)
                        }
                        title={
                          user.isBanned ? "رفع مسدودی" : "مسدود کردن"
                        }
                        aria-label={`${
                          user.isBanned ? "رفع مسدودی" : "مسدود کردن"
                        } ${user.name || "کاربر"}`}
                        className={`${actionClass} ${
                          user.isBanned
                            ? "border-[#bfd9ca] bg-[#edf5f0] text-[#166044] hover:bg-[#d5ecdf]"
                            : "border-[#e7c6cb] bg-[#fbf0f1] text-[#a52332] hover:bg-[#f3dada]"
                        }`}
                      >
                        {user.isBanned ? (
                          <ShieldOff
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        ) : (
                          <Ban
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}