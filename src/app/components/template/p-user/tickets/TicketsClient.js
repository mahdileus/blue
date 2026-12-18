"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FiAlertCircle, FiRefreshCw, FiX } from "react-icons/fi";

import TicketsToolbar from "./TicketsToolbar";
import TicketsTable from "./TicketsTable";
import TicketsPagination from "./TicketsPagination";
import NewTicketModal from "./NewTicketModal";

function parseNonNegativeInteger(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const number = Number(value);

  return Number.isSafeInteger(number) && number >= 0
    ? number
    : null;
}

export default function TicketsClient() {
  const [filters, setFilters] = useState({
    page: 1,
    limit: 10,
    q: "",
    status: "",
  });

  const [search, setSearch] = useState("");
  const [openNew, setOpenNew] = useState(false);
  const [notice, setNotice] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  const [result, setResult] = useState({
    key: "",
    status: "loading",
    tickets: [],
    total: 0,
    pages: 1,
    error: "",
  });

  const params = new URLSearchParams({
    page: String(filters.page),
    limit: String(filters.limit),
  });

  if (filters.q) params.set("q", filters.q);
  if (filters.status) params.set("status", filters.status);

  const query = params.toString();
  const requestKey = `${query}:${refreshVersion}`;

  useEffect(() => {
    const controller = new AbortController();

    async function fetchTickets() {
      setResult({
        key: requestKey,
        status: "loading",
        tickets: [],
        total: 0,
        pages: 1,
        error: "",
      });

      try {
        const response = await fetch(`/api/tickets?${query}`, {
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
          signal: controller.signal,
        });

        const data = await response.json().catch(() => null);

        if (controller.signal.aborted) return;

        if (response.status === 401 || data?.authenticated === false) {
          setResult({
            key: requestKey,
            status: "unauthenticated",
            tickets: [],
            total: 0,
            pages: 1,
            error: "",
          });

          return;
        }

        if (!response.ok || !data || data.success === false) {
          throw new Error(
            typeof data?.message === "string"
              ? data.message
              : "دریافت تیکت‌ها انجام نشد."
          );
        }

        const total = parseNonNegativeInteger(data.total);
        const parsedPages = parseNonNegativeInteger(data.pages);

        if (
          !Array.isArray(data.tickets) ||
          total === null ||
          parsedPages === null
        ) {
          throw new Error("اطلاعات دریافتی تیکت‌ها معتبر نیست.");
        }

        const pages = Math.max(1, parsedPages);

        if (filters.page > pages) {
          setFilters((previous) => ({
            ...previous,
            page: pages,
          }));

          return;
        }

        setResult({
          key: requestKey,
          status: "success",
          tickets: data.tickets.filter(
            (ticket) => ticket && typeof ticket === "object" && ticket._id
          ),
          total,
          pages,
          error: "",
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        setResult({
          key: requestKey,
          status: "error",
          tickets: [],
          total: 0,
          pages: 1,
          error: error?.message || "ارتباط با سرور برقرار نشد.",
        });
      }
    }

    fetchTickets();

    return () => controller.abort();
  }, [query, requestKey, filters.page]);

  const loading =
    result.key !== requestKey || result.status === "loading";

  const hasFilters = Boolean(filters.q || filters.status);

  function handleSearch(event) {
    event.preventDefault();

    setFilters((previous) => ({
      ...previous,
      q: search.trim(),
      page: 1,
    }));
  }

  function resetFilters() {
    setSearch("");

    setFilters((previous) => ({
      ...previous,
      q: "",
      status: "",
      page: 1,
    }));
  }

  function handleCreated() {
    setOpenNew(false);
    resetFilters();
    setNotice("تیکت شما با موفقیت ثبت شد.");
    setRefreshVersion((previous) => previous + 1);
  }

  return (
    <>
      <div
        aria-busy={loading}
        className="min-w-0 overflow-hidden rounded-2xl border border-border bg-white"
      >
        <TicketsToolbar
          q={search}
          setQ={setSearch}
          onSearch={handleSearch}
          status={filters.status}
          setStatus={(value) =>
            setFilters((previous) => ({
              ...previous,
              status: value,
              page: 1,
            }))
          }
          canReset={Boolean(search || filters.q || filters.status)}
          onReset={resetFilters}
          onNew={() => {
            setNotice("");
            setOpenNew(true);
          }}
        />

        {notice && (
          <div className="mx-4 mt-4 flex items-start justify-between gap-3 rounded-md border border-emerald-200 bg-emerald-50 p-3 sm:mx-5">
            <p role="status" className="text-sm leading-6 text-emerald-800">
              {notice}
            </p>

            <button
              type="button"
              onClick={() => setNotice("")}
              aria-label="بستن پیام"
              className="rounded p-1 text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <FiX size={16} aria-hidden="true" />
            </button>
          </div>
        )}

        {!loading && result.status === "unauthenticated" ? (
          <div className="px-5 py-12 text-center">
            <h2 className="text-base font-bold text-text-dark">
              برای مشاهده تیکت‌ها وارد حساب شوید
            </h2>

            <p className="mt-2 text-sm leading-7 text-text-muted">
              نشست شما پایان یافته است یا به حساب کاربری وارد نشده‌اید.
            </p>

            <Link
              href="/login-register"
              className="mt-5 inline-flex min-h-10 items-center justify-center rounded-full bg-action px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              ورود به حساب
            </Link>
          </div>
        ) : !loading && result.status === "error" ? (
          <div className="px-5 py-12 text-center">
            <FiAlertCircle
              size={26}
              aria-hidden="true"
              className="mx-auto text-rose-600"
            />

            <h2 className="mt-4 text-base font-bold text-text-dark">
              دریافت تیکت‌ها انجام نشد
            </h2>

            <p
              role="alert"
              className="mt-2 text-sm leading-7 text-text-muted"
            >
              {result.error}
            </p>

            <button
              type="button"
              onClick={() => setRefreshVersion((previous) => previous + 1)}
              className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-border px-4 py-2 text-sm text-text transition-colors hover:bg-light-gray focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <FiRefreshCw size={16} aria-hidden="true" />
              تلاش مجدد
            </button>
          </div>
        ) : (
          <>
            <TicketsTable
              tickets={loading ? [] : result.tickets}
              loading={loading}
              hasFilters={hasFilters}
            />

            {!loading && (
              <TicketsPagination
                page={filters.page}
                pages={result.pages}
                total={result.total}
                limit={filters.limit}
                onPageChange={(page) => {
                  if (page < 1 || page > result.pages) return;

                  setFilters((previous) => ({
                    ...previous,
                    page,
                  }));
                }}
                onLimitChange={(limit) => {
                  if (![10, 20, 50].includes(limit)) return;

                  setFilters((previous) => ({
                    ...previous,
                    limit,
                    page: 1,
                  }));
                }}
              />
            )}
          </>
        )}
      </div>

      {openNew && (
        <NewTicketModal
          onClose={() => setOpenNew(false)}
          onCreated={handleCreated}
        />
      )}
    </>
  );
}