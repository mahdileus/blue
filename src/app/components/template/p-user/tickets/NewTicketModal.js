"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import {
  FiX,
  FiSend,
  FiLoader,
  FiMessageSquare,
} from "react-icons/fi";

const fieldClass =
  "w-full rounded-2xl border border-border bg-white px-3 py-2.5 " +
  "text-sm text-text outline-none transition-colors " +
  "placeholder:text-text-muted focus:border-primary " +
  "focus-visible:ring-2 focus-visible:ring-primary " +
  "focus-visible:ring-offset-1 disabled:bg-light-gray " +
  "disabled:cursor-not-allowed disabled:opacity-60";

export default function NewTicketModal({ onClose, onCreated }) {
  const dialogRef = useRef(null);
  const submitLock = useRef(false);
  const mountedRef = useRef(false);
  const formId = useId();

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [priority, setPriority] = useState("medium");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [needsLogin, setNeedsLogin] = useState(false);

  useEffect(() => {
    mountedRef.current = true;

    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    document.body.style.overflow = "hidden";

    return () => {
      mountedRef.current = false;

      if (dialog?.open) dialog.close();

      document.body.style.overflow = previousOverflow;

      if (
        previousFocus instanceof HTMLElement &&
        previousFocus.isConnected
      ) {
        previousFocus.focus();
      }
    };
  }, []);

  function closeModal() {
    if (submitLock.current) return;
    onClose();
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitLock.current || needsLogin) return;

    const cleanTitle = title.trim();
    const cleanBody = body.trim();

    if (!cleanTitle || !cleanBody) {
      setError("عنوان و توضیحات درخواست را وارد کنید.");
      return;
    }

    if (!["low", "medium", "high"].includes(priority)) {
      setError("اولویت درخواست معتبر نیست.");
      return;
    }

    submitLock.current = true;
    setLoading(true);
    setError("");

    let created = false;

    try {
      const response = await fetch("/api/tickets", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          title: cleanTitle,
          body: cleanBody,
          priority,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!mountedRef.current) return;

      if (response.status === 401 || data?.authenticated === false) {
        setNeedsLogin(true);
        throw new Error("برای ثبت تیکت، دوباره وارد حساب خود شوید.");
      }

      if (!response.ok || data?.success === false) {
        throw new Error(
          typeof data?.message === "string"
            ? data.message
            : "ثبت تیکت انجام نشد."
        );
      }

      // پاسخ خالی 204 معتبر است؛ پاسخ‌های دیگر باید JSON معتبر داشته باشند.
      if (
        response.status !== 204 &&
        (!data || typeof data !== "object" || Array.isArray(data))
      ) {
        throw new Error(
          "پاسخ سرور معتبر نیست. پیش از ارسال دوباره، فهرست تیکت‌ها را بررسی کنید."
        );
      }

      created = true;
    } catch (error) {
      if (!mountedRef.current) return;

      setError(
        error?.message ||
          "نتیجه ارسال مشخص نیست. اتصال و فهرست تیکت‌ها را بررسی کنید."
      );
    } finally {
      submitLock.current = false;

      if (mountedRef.current) {
        setLoading(false);
      }
    }

    if (created && mountedRef.current) {
      onCreated();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      dir="rtl"
      aria-labelledby={`${formId}-heading`}
      aria-describedby={`${formId}-description`}
      onCancel={(event) => {
        event.preventDefault();
        closeModal();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-2xl border border-border bg-white p-0 font-yekan-bakh text-text shadow-lg backdrop:bg-black/40"
    >
      <header className="flex items-start justify-between gap-3 border-b border-border p-4 sm:p-5">
        <div>
          <div className="flex items-center gap-2">
            <FiMessageSquare
              size={18}
              aria-hidden="true"
              className="text-action"
            />

            <h2
              id={`${formId}-heading`}
              className="text-base font-bold text-text-dark"
            >
              تیکت جدید
            </h2>
          </div>

          <p
            id={`${formId}-description`}
            className="mt-2 text-xs leading-6 text-text-muted"
          >
            موضوع و جزئیات درخواست خود را برای پشتیبانی بنویسید.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={closeModal}
          aria-label="بستن فرم تیکت"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-text-muted transition-colors enabled:hover:bg-light-gray focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40"
        >
          <FiX size={18} aria-hidden="true" />
        </button>
      </header>

      <form
        onSubmit={handleSubmit}
        aria-busy={loading}
        className="space-y-4 p-4 sm:p-5"
      >
        {error && (
          <div className="rounded-md border border-rose-200 bg-rose-50 p-3">
            <p role="alert" className="text-sm leading-7 text-rose-700">
              {error}
            </p>

            {needsLogin && (
              <Link
                href="/login-register"
                className="mt-2 inline-block rounded text-sm font-medium text-rose-800 underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
              >
                ورود به حساب
              </Link>
            )}
          </div>
        )}

        <div>
          <label
            htmlFor={`${formId}-title`}
            className="mb-2 block text-sm font-medium text-text-dark"
          >
            عنوان درخواست
          </label>

          <input
            id={`${formId}-title`}
            name="title"
            type="text"
            autoFocus
            required
            disabled={loading}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="مثلاً: پیگیری وضعیت سفارش"
            className={fieldClass}
          />
        </div>

        <div>
          <label
            htmlFor={`${formId}-body`}
            className="mb-2 block text-sm font-medium text-text-dark"
          >
            توضیحات
          </label>

          <textarea
            id={`${formId}-body`}
            name="body"
            required
            dir="auto"
            rows={6}
            disabled={loading}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="جزئیات درخواست و در صورت نیاز شماره سفارش را وارد کنید."
            className={`${fieldClass} min-h-36 resize-y leading-8`}
          />
        </div>

        <div>
          <label
            htmlFor={`${formId}-priority`}
            className="mb-2 block text-sm font-medium text-text-dark"
          >
            اولویت
          </label>

          <select
            id={`${formId}-priority`}
            name="priority"
            disabled={loading}
            value={priority}
            onChange={(event) => setPriority(event.target.value)}
            className={fieldClass}
          >
            <option value="low">کم</option>
            <option value="medium">متوسط</option>
            <option value="high">زیاد</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            disabled={loading}
            onClick={closeModal}
            className="inline-flex min-h-10 items-center justify-center rounded-2xl border border-border bg-white px-4 py-2 text-sm text-text transition-colors enabled:hover:bg-light-gray focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            انصراف
          </button>

          <button
            type="submit"
            disabled={
              loading ||
              needsLogin ||
              !title.trim() ||
              !body.trim()
            }
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-action px-5 py-2 text-sm font-medium text-white transition-colors enabled:hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <FiLoader
                  size={16}
                  aria-hidden="true"
                  className="motion-safe:animate-spin"
                />
                در حال ثبت…
              </>
            ) : (
              <>
                <FiSend size={16} aria-hidden="true" />
                ثبت تیکت
              </>
            )}
          </button>
        </div>
      </form>
    </dialog>
  );
}