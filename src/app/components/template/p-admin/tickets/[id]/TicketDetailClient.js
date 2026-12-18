"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Loader2,
  MessagesSquare,
} from "lucide-react";

import TicketMeta from "./TicketMeta";
import TicketReplies from "./TicketReplies";
import TicketReplyForm from "./TicketReplyForm";

export default function TicketDetailClient({ id }) {
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [action, setAction] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  const controllerRef = useRef(null);
  const actionLock = useRef(false);

  const endpoint = `/api/admin/tickets/${encodeURIComponent(id)}`;

  useEffect(() => {
    const controller = new AbortController();
    controllerRef.current = controller;

    async function loadTicket() {
      setLoading(true);
      setError("");

      try {
        const res = await fetch(endpoint, {
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });

        const data = await res.json().catch(() => null);

        if (!res.ok || !data?._id || data.success === false) {
          throw new Error(data?.message || "خطا در دریافت تیکت");
        }

        if (!controller.signal.aborted) {
          setTicket(data);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error.message || "خطا در دریافت تیکت");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadTicket();

    return () => controller.abort();
  }, [endpoint, refreshVersion]);

  async function saveTicket(kind, body) {
    if (actionLock.current) return false;

    const controller = controllerRef.current;

    if (!controller || controller.signal.aborted) return false;

    actionLock.current = true;
    setAction(kind);
    setActionError("");

    try {
      const res = await fetch(
        kind === "reply" ? `${endpoint}/reply` : endpoint,
        {
          method: kind === "reply" ? "POST" : "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          signal: controller.signal,
          body: JSON.stringify(body),
        }
      );

      const data = await res.json().catch(() => null);

      if (!res.ok || data?.success === false) {
        throw new Error(
          data?.message ||
            (kind === "reply"
              ? "ارسال پاسخ انجام نشد."
              : "ذخیره تغییرات انجام نشد.")
        );
      }

      if (!data?._id) {
        throw new Error(
          "پاسخ سرور قابل بررسی نیست؛ پیش از تکرار عملیات، صفحه را تازه کنید."
        );
      }

      if (controller.signal.aborted) return false;

      setTicket(data);
      return true;
    } catch (error) {
      if (!controller.signal.aborted) {
        setActionError(error.message || "خطا در ارتباط با سرور");
      }

      return false;
    } finally {
      actionLock.current = false;

      if (!controller.signal.aborted) {
        setAction("");
      }
    }
  }

  return (
    <div className="min-w-0 space-y-4">
      <Link
        href="/p-admin/tickets"
        className="inline-flex items-center gap-2 rounded-lg text-xs text-[#647793] transition-colors hover:text-[#003CFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003cff]"
      >
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
        بازگشت به تیکت‌ها
      </Link>

      {loading ? (
        <div
          role="status"
          className="flex items-center justify-center gap-2 rounded-2xl border border-[#ebe9f3] bg-white px-4 py-16 text-xs text-[#5b6e94]"
        >
          <Loader2
            className="h-4 w-4 animate-spin text-[#003CFF] motion-reduce:animate-none"
            aria-hidden="true"
          />
          در حال دریافت تیکت…
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e7c6cb] bg-[#fbf0f1] p-4 text-xs text-[#a52332]"
        >
          <p>{error}</p>

          <button
            type="button"
            onClick={() => setRefreshVersion((value) => value + 1)}
            className="rounded-lg border border-[#e7c6cb] px-3 py-2 hover:bg-[#f3dada] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003cff]"
          >
            تلاش دوباره
          </button>
        </div>
      ) : ticket ? (
        <div className="overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white">
          <header className="flex items-start gap-3 px-4 py-5 sm:px-5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#d5deed] bg-[#eef2f9] text-[#003CFF]">
              <MessagesSquare className="h-5 w-5" aria-hidden="true" />
            </div>

            <div className="min-w-0">
              <h1 className="break-words text-base font-bold leading-7 text-[#141414]">
                {ticket.title}
              </h1>

              <p className="mt-1 break-all text-[10px] text-[#6a6663]">
                شناسه تیکت: <bdi>{ticket._id}</bdi>
              </p>
            </div>
          </header>

          <TicketMeta
            ticket={ticket}
            disabled={Boolean(action)}
            saving={action === "meta"}
            onChange={(values) => saveTicket("meta", values)}
          />

          <div className="space-y-6 p-4 sm:p-5">
            {actionError && (
              <p
                role="alert"
                className="rounded-lg border border-[#e7c6cb] bg-[#fbf0f1] p-3 text-xs leading-6 text-[#a52332]"
              >
                {actionError}
              </p>
            )}

            <section aria-label="شرح تیکت">
              <h2 className="mb-3 text-xs font-semibold text-[#4263ce]">
                شرح درخواست
              </h2>

              <div className="rounded-xl border border-[#e1e7f0] bg-[#f8f9fb] p-4">
                <p
                  dir="auto"
                  className="whitespace-pre-wrap break-words text-sm leading-8 text-[#40516d]"
                >
                  {ticket.body || "متنی ثبت نشده است."}
                </p>
              </div>
            </section>

            <TicketReplies replies={ticket.replies || []} />

            <TicketReplyForm
              key={ticket._id}
              disabled={Boolean(action)}
              sending={action === "reply"}
              onSend={(message) => saveTicket("reply", { message })}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}