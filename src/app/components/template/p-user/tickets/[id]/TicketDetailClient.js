"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Loader2,
  LockKeyhole,
  MessagesSquare,
} from "lucide-react";

import TicketMeta from "./TicketMeta";
import TicketReplies from "./TicketReplies";
import TicketReplyForm from "./TicketReplyForm";

export default function TicketDetailClient({ id }) {
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [replyError, setReplyError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  const controllerRef = useRef(null);
  const sendLock = useRef(false);

  const endpoint = `/api/tickets/${encodeURIComponent(id)}`;

  useEffect(() => {
    const controller = new AbortController();
    controllerRef.current = controller;

    async function fetchTicket() {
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

    fetchTicket();

    return () => controller.abort();
  }, [endpoint, refreshVersion]);

  async function sendReply(message) {
    const text = message.trim();
    const controller = controllerRef.current;

    if (
      !text ||
      sendLock.current ||
      ticket?.status === "closed" ||
      !controller ||
      controller.signal.aborted
    ) {
      return false;
    }

    sendLock.current = true;
    setSending(true);
    setReplyError("");
    setNotice("");

    try {
      const res = await fetch(`${endpoint}/reply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        signal: controller.signal,
        body: JSON.stringify({ message: text }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok || data?.success === false) {
        throw new Error(data?.message || "ارسال پاسخ انجام نشد.");
      }

      if (!data?._id) {
        throw new Error(
          "پاسخ سرور قابل بررسی نیست؛ پیش از ارسال دوباره، صفحه را تازه کنید."
        );
      }

      if (controller.signal.aborted) return false;

      setTicket(data);
      setNotice("پاسخ شما ثبت شد.");
      return true;
    } catch (error) {
      if (!controller.signal.aborted) {
        setReplyError(error.message || "خطا در ارتباط با سرور");
      }

      return false;
    } finally {
      sendLock.current = false;

      if (!controller.signal.aborted) {
        setSending(false);
      }
    }
  }

  return (
    <div className="min-w-0 space-y-4">
      <Link
        href="/p-user/tickets"
        className="inline-flex items-center gap-2 rounded-lg text-xs text-[#647793] transition-colors hover:text-[#003CFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003cff]"
      >
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
        بازگشت به تیکت‌های من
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

          <TicketMeta ticket={ticket} />

          <div className="space-y-6 p-4 sm:p-5">
            <TicketReplies ticket={ticket} />

            {replyError && (
              <p
                role="alert"
                className="rounded-lg border border-[#e7c6cb] bg-[#fbf0f1] p-3 text-xs leading-6 text-[#a52332]"
              >
                {replyError}
              </p>
            )}

            {notice && (
              <p
                role="status"
                className="rounded-lg border border-[#b3d7c2] bg-[#edf5f0] p-3 text-xs text-[#166044]"
              >
                {notice}
              </p>
            )}

            {ticket.status === "closed" ? (
              <div className="flex items-start gap-2 rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] p-4 text-xs leading-6 text-[#647793]">
                <LockKeyhole
                  className="mt-1 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />

                <p>
                  این تیکت بسته شده است. برای درخواست جدید،
                  از بخش «تیکت‌های من» یک تیکت ثبت کنید.
                </p>
              </div>
            ) : (
              <TicketReplyForm
                onSend={sendReply}
                sending={sending}
              />
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}