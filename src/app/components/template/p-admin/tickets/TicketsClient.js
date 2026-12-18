"use client";

import { useEffect, useMemo, useState } from "react";
import TicketsToolbar from "./TicketsToolbar";
import TicketsTable from "./TicketsTable";
import TicketsPagination from "./TicketsPagination";

export default function TicketsClient() {
  const [tickets, setTickets] = useState([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  const query = useMemo(() => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });

    if (q.trim()) params.set("q", q.trim());
    if (status) params.set("status", status);
    if (priority) params.set("priority", priority);

    return params.toString();
  }, [page, limit, q, status, priority]);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchTickets() {
      setLoading(true);
      setError("");

      try {
        const res = await fetch(`/api/admin/tickets?${query}`, {
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });

        const data = await res.json().catch(() => null);

        if (!res.ok || !data || data.success === false) {
          throw new Error(data?.message || "خطا در دریافت تیکت‌ها");
        }

        if (controller.signal.aborted) return;

        const parsedPages = Number(data.pages);
        const parsedTotal = Number(data.total);

        const nextPages = Number.isFinite(parsedPages)
          ? Math.max(1, Math.floor(parsedPages))
          : 1;

        // مثلاً پس از حذف آخرین تیکت صفحه.
        if (page > nextPages) {
          setPage(nextPages);
          return;
        }

        setTickets(Array.isArray(data.tickets) ? data.tickets : []);
        setPages(nextPages);
        setTotal(
          Number.isFinite(parsedTotal)
            ? Math.max(0, Math.floor(parsedTotal))
            : 0
        );
      } catch (error) {
        if (controller.signal.aborted) return;

        setError(error.message || "خطا در دریافت تیکت‌ها");
        setTickets([]);
        setTotal(0);
        setPages(1);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchTickets();

    return () => controller.abort();
  }, [query, page, refreshVersion]);

  function changeFilter(setter, value) {
    setPage(1);
    setter(value);
  }

  function resetFilters() {
    setQ("");
    setStatus("");
    setPriority("");
    setPage(1);
  }

  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white">
      <TicketsToolbar
        q={q}
        setQ={(value) => changeFilter(setQ, value)}
        status={status}
        setStatus={(value) => changeFilter(setStatus, value)}
        priority={priority}
        setPriority={(value) => changeFilter(setPriority, value)}
        onReset={resetFilters}
      />

      {error ? (
        <div
          role="alert"
          className="m-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e7c6cb] bg-[#fbf0f1] p-4 text-xs text-[#a52332]"
        >
          <p>{error}</p>

          <button
            type="button"
            onClick={() => setRefreshVersion((value) => value + 1)}
            className="rounded-md border border-[#e7c6cb] px-3 py-2 font-medium transition-colors hover:bg-[#f3dada] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003cff]"
          >
            تلاش دوباره
          </button>
        </div>
      ) : (
        <>
          <TicketsTable tickets={tickets} loading={loading} />

          <TicketsPagination
            page={page}
            pages={pages}
            total={total}
            limit={limit}
            disabled={loading}
            onPageChange={setPage}
            onLimitChange={(value) => {
              setPage(1);
              setLimit(Number(value));
            }}
          />
        </>
      )}
    </div>
  );
}