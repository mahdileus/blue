"use client";

import React, { useState, useEffect } from "react";
import {
  Search,
  CheckCircle,
  XCircle,
  Eye,
  ChevronRight,
  ChevronLeft,
  Filter,
  Building2,
  Loader2,
  Inbox,
} from "lucide-react";
import toast from "react-hot-toast";
import PartnerDetailModal from "./PartnerDetailModal";
import AdminPagination from "@/app/components/module/shared/AdminPagination";
const PartnerRequestsTable = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(null);
  const [limit, setLimit] = useState(10);

  const [status, setStatus] = useState("pending");
  const [searchTerm, setSearchTerm] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");

  const [selectedUser, setSelectedUser] = useState(null);
  const [refreshVersion, setRefreshVersion] = useState(0);

  // برای refreshData مودال جزئیات نیز استفاده می‌شود.
  const fetchRequests = () => {
    setRefreshVersion((previous) => previous + 1);
  };

  useEffect(() => {
    const controller = new AbortController();

    async function loadRequests() {
      setLoading(true);

      try {
        const query = new URLSearchParams({
          page: String(page),
          limit: String(limit),
          status,
          search: appliedSearch,
        });

        const res = await fetch(
          `/api/admin/partner-requests?${query.toString()}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data = await res.json();

        if (!res.ok || data?.success === false) {
          throw new Error(
            data?.message || "خطا در دریافت درخواست‌ها"
          );
        }

        if (controller.signal.aborted) return;

        const parsedPages = Number(data?.pagination?.pages);

        const nextPages =
          Number.isFinite(parsedPages) && parsedPages > 0
            ? Math.floor(parsedPages)
            : 1;

        // مثلاً آخرین درخواستِ آخرین صفحه تأیید شده است.
        if (page > nextPages) {
          setPage(nextPages);
          return;
        }

        const rawTotal = data?.pagination?.total;
        const parsedTotal = Number(rawTotal);

        setRequests(
          Array.isArray(data?.requests) ? data.requests : []
        );

        setTotalPages(nextPages);

        setTotal(
          rawTotal !== undefined &&
            rawTotal !== null &&
            Number.isFinite(parsedTotal) &&
            parsedTotal >= 0
            ? parsedTotal
            : null
        );
      } catch (error) {
        if (controller.signal.aborted) return;

        console.error("Fetch partner requests error:", error);

        toast.error(
          error.message || "خطا در بارگذاری داده‌ها"
        );

        setRequests([]);
        setTotalPages(1);
        setTotal(null);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadRequests();

    return () => controller.abort();
  }, [page, limit, status, appliedSearch, refreshVersion]);

  const handleSearch = (event) => {
    event.preventDefault();

    setPage(1);
    setAppliedSearch(searchTerm.trim());
    setRefreshVersion((previous) => previous + 1);
  };

  const handleLimitChange = (value) => {
    setPage(1);
    setLimit(Number(value));
  };
  const formatDate = (value) => {
    if (!value) return "-";

    try {
      return new Date(value).toLocaleDateString("fa-IR");
    } catch {
      return "-";
    }
  };

  const getStatusBadge = (partnerStatus) => {
    const statuses = {
      PENDING: {
        label: "در انتظار بررسی",
        classes: "border-[#e4c998] bg-[#f5e5c9] text-[#8a5313]",
      },
      APPROVED: {
        label: "تأیید شده",
        classes: "border-[#b3d7c2] bg-[#d5ecdf] text-[#166044]",
      },
      REJECTED: {
        label: "رد شده",
        classes: "border-[#e7b7bd] bg-[#f3dada] text-[#a52332]",
      },
    };

    const config = statuses[partnerStatus] || {
      label: "نامشخص",
      classes: "border-[#cbd5e1] bg-[#e2e8f0] text-[#475569]",
    };

    return (
      <span
        className={`
          inline-flex items-center gap-1.5
          whitespace-nowrap rounded-lg border
          px-2.5 py-1 text-[11px] font-semibold
          ${config.classes}
        `}
      >
        <span
          aria-hidden="true"
          className="h-[5px] w-[5px] shrink-0 rounded-full bg-current"
        />
        {config.label}
      </span>
    );
  };

  return (
    <>
      <section
        dir="rtl"
        className="
          min-w-0 overflow-hidden rounded-2xl
          border border-[#ebe9f3] bg-white
          text-[#141414]
        "
      >
        {/* عنوان */}
        <header className="flex items-start gap-3 px-4 py-5 sm:px-5">
          <div
            className="
              flex h-10 w-10 shrink-0 items-center justify-center
              rounded-xl border border-[#d5deed]
              bg-[#eef2f9] text-[#003CFF]
            "
          >
            <Building2 className="h-[18px] w-[18px]" />
          </div>

          <div className="min-w-0">
            <h1 className="text-base font-bold leading-7 text-[#141414]">
              درخواست‌های همکاری
            </h1>

            <p className="mt-0.5 text-xs leading-6 text-[#5b6e94]">
              بررسی و مدیریت درخواست‌های همکاری کاربران
            </p>
          </div>
        </header>

        {/* جستجو و فیلتر */}
        <div
          className="
            flex flex-col gap-3 border-y border-[#e5eaf2]
            bg-[#f8f9fb] px-4 py-3
            sm:flex-row sm:items-center sm:justify-between sm:px-5
          "
        >
          <form
            onSubmit={handleSearch}
            role="search"
            className="flex w-full items-center gap-2 sm:max-w-md"
          >
            <div className="relative min-w-0 flex-1">
              <Search
                aria-hidden="true"
                className="
                  pointer-events-none absolute right-3 top-1/2
                  h-4 w-4 -translate-y-1/2 text-[#8493ab]
                "
              />

              <input
                type="search"
                aria-label="جستجوی درخواست با نام یا شماره تماس"
                placeholder="جستجوی نام یا شماره تماس"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="
                  h-10 w-full min-w-0 rounded-lg
                  border border-[#d8e0ee] bg-white
                  pr-9 pl-3 text-xs text-[#141414]
                  outline-none transition-colors
                  placeholder:text-[#8493ab]
                  focus:border-[#b1c0db]
                  focus:ring-2 focus:ring-[#003CFF]/10
                "
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="
                inline-flex h-10 shrink-0 items-center justify-center
                rounded-lg border border-[#c5d1e4]
                bg-[#e8eef7] px-3.5
                text-xs font-semibold text-[#003CFF]
                transition-colors
                hover:border-[#aabdd9] hover:bg-[#dde6f3]
                focus-visible:outline-none
                focus-visible:ring-2 focus-visible:ring-[#003cff]
                focus-visible:ring-offset-2
                disabled:cursor-not-allowed disabled:opacity-50
              "
            >
              جستجو
            </button>
          </form>

          <div className="relative w-full sm:w-[180px] sm:shrink-0">
            <Filter
              aria-hidden="true"
              className="
                pointer-events-none absolute right-3 top-1/2
                h-3.5 w-3.5 -translate-y-1/2 text-[#5b6e94]
              "
            />

            <select
              aria-label="فیلتر وضعیت درخواست"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className="
                h-10 w-full cursor-pointer appearance-none
                rounded-lg border border-[#d8e0ee]
                bg-white pr-9 pl-8
                text-xs font-medium text-[#4263ce]
                outline-none transition-colors
                hover:border-[#b8c7e0]
                focus:border-[#b1c0db]
                focus:ring-2 focus:ring-[#003CFF]/10
              "
            >
              <option value="all">همه وضعیت‌ها</option>
              <option value="pending">در انتظار بررسی</option>
              <option value="approved">تأیید شده</option>
              <option value="rejected">رد شده</option>
            </select>

            <svg
              aria-hidden="true"
              className="
                pointer-events-none absolute left-3 top-1/2
                -translate-y-1/2 text-[#5b6e94]
              "
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </div>
        </div>

        {/* جدول */}
        <div className="w-full overflow-x-auto">
          <table
            aria-label="فهرست درخواست‌های همکاری"
            aria-busy={loading}
            className="w-full min-w-[940px] border-collapse text-right text-xs"
          >
            <thead>
              <tr className="border-b border-[#e5eaf2] bg-[#fbfcfe] text-[#5b6e94]">
                {[
                  "کاربر",
                  "شماره تماس",
                  "شرکت / برند",
                  "تلفن همکاری",
                  "وضعیت",
                  "تاریخ درخواست",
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
                  className="whitespace-nowrap px-4 py-3.5 text-center font-medium"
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
                        aria-hidden="true"
                        className="h-4 w-4 animate-spin text-[#003CFF] motion-reduce:animate-none"
                      />
                      <span>در حال دریافت درخواست‌ها…</span>
                    </div>
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-14">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <div
                        className="
                          flex h-11 w-11 items-center justify-center
                          rounded-xl border border-[#e2e8f1]
                          bg-[#f4f7fb] text-[#8493ab]
                        "
                      >
                        <Inbox aria-hidden="true" className="h-5 w-5" />
                      </div>

                      <div>
                        <p className="font-semibold text-[#4263ce]">
                          درخواستی پیدا نشد
                        </p>
                        <p className="mt-1.5 text-[11px] leading-6 text-[#8493ab]">
                          عبارت جستجو یا وضعیت انتخاب‌شده را تغییر دهید.
                        </p>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                requests.map((user) => (
                  <tr
                    key={user.id || user._id}
                    className="transition-colors hover:bg-[#f8f9fb]"
                  >
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="
                            flex h-9 w-9 shrink-0 items-center justify-center
                            rounded-lg border border-[#ebe9f3]
                            bg-[#eceff5] text-xs font-bold text-[#536d97]
                          "
                        >
                          {(user.name || "ک").slice(0, 1)}
                        </span>

                        <div className="min-w-0">
                          <p
                            title={user.name || "بدون نام"}
                            className="max-w-[180px] truncate font-semibold text-[#141414]"
                          >
                            {user.name || "بدون نام"}
                          </p>

                          <p className="mt-1 text-[10px] text-[#8493ab]">
                            شناسه:{" "}
                            <span
                              dir="ltr"
                              title={String(user.id || user._id || "")}
                              className="inline-block max-w-[130px] truncate align-bottom"
                            >
                              {user.id || user._id || "—"}
                            </span>
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-[#536782]">
                      <bdi dir="ltr">{user.phone || "—"}</bdi>
                    </td>

                    <td className="px-4 py-4">
                      <span
                        title={user.partnerInfo?.companyName || ""}
                        className="block max-w-[180px] truncate font-medium text-[#4263ce]"
                      >
                        {user.partnerInfo?.companyName || "—"}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-[#536782]">
                      <bdi dir="ltr">
                        {user.partnerInfo?.phone || "—"}
                      </bdi>
                    </td>

                    <td className="whitespace-nowrap px-4 py-4">
                      {getStatusBadge(user.partnerStatus)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-[#5b6e94]">
                      {formatDate(user.partnerInfo?.requestedAt)}
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedUser(user)}
                          title="مشاهده جزئیات"
                          aria-label={`مشاهده جزئیات ${user.name || "کاربر"}`}
                          className="
                            inline-flex h-8 w-8 items-center justify-center
                            rounded-lg border border-[#d8e0ee]
                            bg-white text-[#536d97]
                            transition-colors
                            hover:border-[#b8c7e0] hover:bg-[#e8eef7]
                            hover:text-[#003CFF]
                            focus-visible:outline-none
                            focus-visible:ring-2 focus-visible:ring-[#003cff]
                            focus-visible:ring-offset-2
                          "
                        >
                          <Eye aria-hidden="true" className="h-3.5 w-3.5" />
                        </button>

                        {user.partnerStatus === "PENDING" && (
                          <>
                            <button
                              type="button"
                              onClick={() => setSelectedUser(user)}
                              title="بررسی و تأیید درخواست"
                              aria-label={`بررسی و تأیید درخواست ${user.name || "کاربر"}`}
                              className="
                                inline-flex h-8 w-8 items-center justify-center
                                rounded-lg border border-[#cce1d5]
                                bg-[#eff6f2] text-[#28704f]
                                transition-colors
                                hover:border-[#b3d7c2] hover:bg-[#d5ecdf]
                                focus-visible:outline-none
                                focus-visible:ring-2 focus-visible:ring-[#003cff]
                                focus-visible:ring-offset-2
                              "
                            >
                              <CheckCircle
                                aria-hidden="true"
                                className="h-3.5 w-3.5"
                              />
                            </button>

                            <button
                              type="button"
                              onClick={() => setSelectedUser(user)}
                              title="بررسی و رد درخواست"
                              aria-label={`بررسی و رد درخواست ${user.name || "کاربر"}`}
                              className="
                                inline-flex h-8 w-8 items-center justify-center
                                rounded-lg border border-[#ecd3d6]
                                bg-[#fbf1f2] text-[#a23b48]
                                transition-colors
                                hover:border-[#e7b7bd] hover:bg-[#f3dada]
                                focus-visible:outline-none
                                focus-visible:ring-2 focus-visible:ring-[#003cff]
                                focus-visible:ring-offset-2
                              "
                            >
                              <XCircle
                                aria-hidden="true"
                                className="h-3.5 w-3.5"
                              />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* صفحه‌بندی یکپارچه با جدول */}
        <AdminPagination
          page={page}
          pages={totalPages}
          total={total}
          limit={limit}
          disabled={loading}
          onPage={setPage}
          onLimit={handleLimitChange}
          totalLabel="درخواست"
        />
      </section>

      {selectedUser && (
        <PartnerDetailModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          refreshData={fetchRequests}
        />
      )}
    </>
  );
};

export default PartnerRequestsTable;
